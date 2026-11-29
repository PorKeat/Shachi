use std::collections::HashMap;

use serde::{Deserialize, Serialize};

use crate::security::validation;
use crate::transport::{openssh::OpenSshTransport, SshTarget};

const MAX_DISKS: usize = 8;
const MAX_PROCESSES: usize = 8;
const SAMPLE_SECONDS: f64 = 1.0;

const MARKERS: [&str; 10] = [
    "__PD_STAT1__",
    "__PD_NET1__",
    "__PD_MEM__",
    "__PD_LOAD__",
    "__PD_UPTIME__",
    "__PD_CORES__",
    "__PD_DF__",
    "__PD_PS__",
    "__PD_STAT2__",
    "__PD_NET2__",
];

const MONITOR_SCRIPT: &str = r#"printf '__PD_STAT1__\n'
head -n 1 /proc/stat 2>/dev/null || true
printf '__PD_NET1__\n'
cat /proc/net/dev 2>/dev/null || true
printf '__PD_MEM__\n'
cat /proc/meminfo 2>/dev/null || true
printf '__PD_LOAD__\n'
cat /proc/loadavg 2>/dev/null || true
printf '__PD_UPTIME__\n'
cat /proc/uptime 2>/dev/null || true
printf '__PD_CORES__\n'
nproc 2>/dev/null || getconf _NPROCESSORS_ONLN 2>/dev/null || grep -c '^processor' /proc/cpuinfo 2>/dev/null || true
printf '__PD_DF__\n'
df -P -k -x tmpfs -x devtmpfs -x squashfs 2>/dev/null || df -P -k 2>/dev/null || true
printf '__PD_PS__\n'
ps -eo pid=,user=,pcpu=,pmem=,stat=,comm= --sort=-pcpu 2>/dev/null | head -n 8 || true
sleep 1
printf '__PD_STAT2__\n'
head -n 1 /proc/stat 2>/dev/null || true
printf '__PD_NET2__\n'
cat /proc/net/dev 2>/dev/null || true
"#;

#[derive(Debug, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MonitorRequest {
    pub host: String,
    pub port: u16,
    pub user: String,
    pub timeout_secs: Option<u64>,
    #[serde(default)]
    pub identity_file: Option<String>,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MonitorDisk {
    pub filesystem: String,
    pub mount: String,
    pub used_percent: f64,
    pub used_bytes: u64,
    pub total_bytes: u64,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MonitorProcess {
    pub pid: u32,
    pub name: String,
    pub user: String,
    pub cpu: f64,
    pub memory: f64,
    pub state: String,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct MonitorSnapshot {
    pub cpu_percent: f64,
    pub cpu_cores: u32,
    pub load_average: String,
    pub memory_percent: f64,
    pub memory_used_bytes: u64,
    pub memory_total_bytes: u64,
    pub disk_percent: f64,
    pub disk_used_bytes: u64,
    pub disk_total_bytes: u64,
    pub network_rx_bytes_per_sec: f64,
    pub network_tx_bytes_per_sec: f64,
    pub uptime_seconds: u64,
    pub disks: Vec<MonitorDisk>,
    pub processes: Vec<MonitorProcess>,
    pub duration_ms: u64,
}

pub async fn snapshot(request: MonitorRequest) -> Result<MonitorSnapshot, String> {
    validation::validate_ssh_target(&request.host, request.port, &request.user)?;
    validation::validate_identity_file(request.identity_file.as_deref())?;

    let target = SshTarget {
        host: request.host,
        port: request.port,
        user: request.user,
        timeout_secs: request.timeout_secs.unwrap_or(12).clamp(5, 30),
        identity_file: request.identity_file.filter(|path| !path.trim().is_empty()),
    };

    let started = std::time::Instant::now();
    let output = OpenSshTransport
        .run_fixed(&target, MONITOR_SCRIPT)
        .await
        .map_err(|error| error.to_string())?;

    if !output.ok {
        let detail = output.stderr.trim();
        return Err(if detail.is_empty() {
            format!(
                "Monitoring command exited with code {}.",
                output
                    .exit_code
                    .map(|code| code.to_string())
                    .unwrap_or_else(|| "unknown".to_string())
            )
        } else {
            detail.to_string()
        });
    }

    parse_snapshot(&output.stdout, started.elapsed().as_millis() as u64)
}

struct Sections<'a> {
    values: HashMap<&'a str, String>,
}

impl<'a> Sections<'a> {
    fn parse(stdout: &'a str) -> Self {
        let mut values: HashMap<&str, String> = HashMap::new();
        let mut current: Option<&str> = None;

        for raw_line in stdout.lines() {
            let line = raw_line.trim();
            if let Some(marker) = MARKERS.iter().find(|marker| **marker == line) {
                current = Some(marker);
                values.entry(marker).or_default();
                continue;
            }
            if let Some(marker) = current {
                let target = values.entry(marker).or_default();
                target.push_str(raw_line.trim_end());
                target.push('\n');
            }
        }

        Self { values }
    }

    fn get(&self, marker: &str) -> &str {
        self.values.get(marker).map(String::as_str).unwrap_or("")
    }
}

fn parse_snapshot(stdout: &str, duration_ms: u64) -> Result<MonitorSnapshot, String> {
    let sections = Sections::parse(stdout);

    let (total_before, idle_before) = parse_cpu(sections.get("__PD_STAT1__"))
        .ok_or_else(|| "The host did not return /proc/stat metrics.".to_string())?;
    let (total_after, idle_after) = parse_cpu(sections.get("__PD_STAT2__"))
        .ok_or_else(|| "The host did not return a second CPU sample.".to_string())?;

    let total_delta = total_after.saturating_sub(total_before);
    let idle_delta = idle_after.saturating_sub(idle_before);
    let cpu_percent = if total_delta > 0 {
        round1(((total_delta.saturating_sub(idle_delta)) as f64 / total_delta as f64) * 100.0)
    } else {
        0.0
    }
    .clamp(0.0, 100.0);

    let (memory_total_bytes, memory_available_bytes) = parse_memory(sections.get("__PD_MEM__"))
        .ok_or_else(|| "The host did not return /proc/meminfo metrics.".to_string())?;
    let memory_used_bytes = memory_total_bytes.saturating_sub(memory_available_bytes);
    let memory_percent = if memory_total_bytes > 0 {
        round1((memory_used_bytes as f64 / memory_total_bytes as f64) * 100.0)
    } else {
        0.0
    }
    .clamp(0.0, 100.0);

    let disks = parse_disks(sections.get("__PD_DF__"));
    let (disk_used_bytes, disk_total_bytes, disk_percent) = root_disk(&disks);
    let (rx_before, tx_before) = parse_network(sections.get("__PD_NET1__"));
    let (rx_after, tx_after) = parse_network(sections.get("__PD_NET2__"));
    let network_rx_bytes_per_sec =
        round1(rx_after.saturating_sub(rx_before) as f64 / SAMPLE_SECONDS);
    let network_tx_bytes_per_sec =
        round1(tx_after.saturating_sub(tx_before) as f64 / SAMPLE_SECONDS);

    let cpu_cores = sections
        .get("__PD_CORES__")
        .split_whitespace()
        .find_map(|value| value.parse::<u32>().ok())
        .unwrap_or(0);
    let load_average = parse_load(sections.get("__PD_LOAD__"));
    let uptime_seconds = sections
        .get("__PD_UPTIME__")
        .split_whitespace()
        .find_map(|value| value.parse::<f64>().ok())
        .map(|value| value.max(0.0) as u64)
        .unwrap_or(0);
    let processes = parse_processes(sections.get("__PD_PS__"));

    Ok(MonitorSnapshot {
        cpu_percent,
        cpu_cores,
        load_average,
        memory_percent,
        memory_used_bytes,
        memory_total_bytes,
        disk_percent,
        disk_used_bytes,
        disk_total_bytes,
        network_rx_bytes_per_sec,
        network_tx_bytes_per_sec,
        uptime_seconds,
        disks,
        processes,
        duration_ms,
    })
}

fn parse_cpu(text: &str) -> Option<(u64, u64)> {
    let line = text
        .lines()
        .find(|line| line.trim_start().starts_with("cpu "))?;
    let values: Vec<u64> = line
        .split_whitespace()
        .skip(1)
        .filter_map(|value| value.parse::<u64>().ok())
        .collect();
    if values.len() < 4 {
        return None;
    }
    let idle = values[3].saturating_add(*values.get(4).unwrap_or(&0));
    let total = values.iter().sum();
    Some((total, idle))
}

fn parse_network(text: &str) -> (u64, u64) {
    let mut physical = (0u64, 0u64);
    let mut physical_seen = false;
    let mut fallback = (0u64, 0u64);

    for line in text.lines() {
        let Some((interface, values)) = line.split_once(':') else {
            continue;
        };
        let interface = interface.trim();
        if interface == "lo" {
            continue;
        }
        let counters: Vec<u64> = values
            .split_whitespace()
            .filter_map(|value| value.parse::<u64>().ok())
            .collect();
        if counters.len() < 9 {
            continue;
        }
        let rx = counters[0];
        let tx = counters[8];
        fallback.0 = fallback.0.saturating_add(rx);
        fallback.1 = fallback.1.saturating_add(tx);
        if is_physical_interface(interface) {
            physical_seen = true;
            physical.0 = physical.0.saturating_add(rx);
            physical.1 = physical.1.saturating_add(tx);
        }
    }

    if physical_seen {
        physical
    } else {
        fallback
    }
}

fn is_physical_interface(name: &str) -> bool {
    ["eth", "en", "wl", "bond", "team", "ib"]
        .iter()
        .any(|prefix| name.starts_with(prefix))
}

fn parse_memory(text: &str) -> Option<(u64, u64)> {
    let mut values = HashMap::new();
    for line in text.lines() {
        let Some((key, rest)) = line.split_once(':') else {
            continue;
        };
        let Some(value) = rest
            .split_whitespace()
            .next()
            .and_then(|value| value.parse::<u64>().ok())
        else {
            continue;
        };
        values.insert(key.trim(), value);
    }

    let total = *values.get("MemTotal")?;
    let available = values
        .get("MemAvailable")
        .copied()
        .or_else(|| {
            let free = values.get("MemFree")?;
            let buffers = values.get("Buffers").unwrap_or(&0);
            let cached = values.get("Cached").unwrap_or(&0);
            Some(free.saturating_add(*buffers).saturating_add(*cached))
        })
        .unwrap_or(0);
    Some((total.saturating_mul(1024), available.saturating_mul(1024)))
}

fn parse_disks(text: &str) -> Vec<MonitorDisk> {
    let mut disks = Vec::new();
    let mut mounts = std::collections::HashSet::new();

    for line in text.lines() {
        let fields: Vec<&str> = line.split_whitespace().collect();
        if fields.len() < 6 {
            continue;
        }
        let Ok(blocks) = fields[1].parse::<u64>() else {
            continue;
        };
        let Ok(used) = fields[2].parse::<u64>() else {
            continue;
        };
        let mount = fields[5..].join(" ");
        if mount.is_empty()
            || mount == "/proc"
            || mount.starts_with("/proc/")
            || mount == "/sys"
            || mount.starts_with("/sys/")
            || mount == "/dev"
            || mount.starts_with("/dev/")
            || mount == "/run"
            || mount.starts_with("/run/")
        {
            continue;
        }
        if !mounts.insert(mount.clone()) {
            continue;
        }
        let total_bytes = blocks.saturating_mul(1024);
        let used_bytes = used.saturating_mul(1024);
        let used_percent = if blocks > 0 {
            round1((used.min(blocks) as f64 / blocks as f64) * 100.0)
        } else {
            0.0
        }
        .clamp(0.0, 100.0);
        disks.push(MonitorDisk {
            filesystem: fields[0].to_string(),
            mount,
            used_percent,
            used_bytes,
            total_bytes,
        });
        if disks.len() >= MAX_DISKS {
            break;
        }
    }

    disks.sort_by(|left, right| {
        let left_root = left.mount == "/";
        let right_root = right.mount == "/";
        right_root
            .cmp(&left_root)
            .then_with(|| right.used_percent.total_cmp(&left.used_percent))
    });
    disks
}

fn root_disk(disks: &[MonitorDisk]) -> (u64, u64, f64) {
    let root = disks
        .iter()
        .find(|disk| disk.mount == "/")
        .or_else(|| disks.first());
    match root {
        Some(disk) => (disk.used_bytes, disk.total_bytes, disk.used_percent),
        None => (0, 0, 0.0),
    }
}

fn parse_load(text: &str) -> String {
    let values: Vec<&str> = text
        .split_whitespace()
        .take(3)
        .filter(|value| value.parse::<f64>().is_ok())
        .collect();
    if values.len() == 3 {
        values.join(" / ")
    } else {
        "—".to_string()
    }
}

fn parse_processes(text: &str) -> Vec<MonitorProcess> {
    let mut processes = Vec::new();
    for line in text.lines() {
        let mut fields = line.split_whitespace();
        let Some(pid) = fields.next().and_then(|value| value.parse::<u32>().ok()) else {
            continue;
        };
        let Some(user) = fields.next() else {
            continue;
        };
        let Some(cpu) = fields.next().and_then(|value| value.parse::<f64>().ok()) else {
            continue;
        };
        let Some(memory) = fields.next().and_then(|value| value.parse::<f64>().ok()) else {
            continue;
        };
        let Some(state) = fields.next() else {
            continue;
        };
        let name = fields.collect::<Vec<_>>().join(" ");
        if name.is_empty() || name == "ps" || name == "head" || name == "sh" || name == "bash" {
            continue;
        }
        let state = match state.chars().next().unwrap_or('?') {
            'R' => "running",
            'S' | 'D' | 'I' => "sleeping",
            'T' => "stopped",
            'Z' => "zombie",
            _ => "unknown",
        }
        .to_string();
        processes.push(MonitorProcess {
            pid,
            name,
            user: user.to_string(),
            cpu: round1(cpu).clamp(0.0, 9999.0),
            memory: round1(memory).clamp(0.0, 100.0),
            state,
        });
        if processes.len() >= MAX_PROCESSES {
            break;
        }
    }
    processes
}

fn round1(value: f64) -> f64 {
    (value * 10.0).round() / 10.0
}

#[cfg(test)]
mod tests {
    use super::*;

    const SAMPLE: &str = r#"__PD_STAT1__
cpu  100 0 50 850 0 0 0 0 0 0
__PD_NET1__
Inter-|   Receive                                                |  Transmit
 face |bytes    packets errs drop fifo frame compressed multicast|bytes    packets errs drop fifo colls carrier compressed
    lo: 100 1 0 0 0 0 0 0 100 1 0 0 0 0 0 0
  eth0: 1000 10 0 0 0 0 0 0 500 10 0 0 0 0 0 0
docker0: 50000 50 0 0 0 0 0 0 40000 40 0 0 0 0 0 0
__PD_MEM__
MemTotal:       16384000 kB
MemFree:         1000000 kB
MemAvailable:    5242880 kB
Buffers:          200000 kB
Cached:          3000000 kB
__PD_LOAD__
0.82 0.74 0.61 1/234 5678
__PD_UPTIME__
3628800.50 100.00
__PD_CORES__
8
__PD_DF__
Filesystem     1024-blocks     Used Available Capacity Mounted on
/dev/sda1         83886080 46170898  33554432      54% /
/dev/sdb1        125829120 74344038  46170882      59% /var/log
tmpfs              1638400        0   1638400       0% /dev/shm
__PD_PS__
  9999 root         100.0   0.0 R    ps
  1842 deploy        18.2  12.4 Ss   node
   902 postgres       8.1  18.2 S    postgres
  1430 root           3.4   4.1 S    dockerd
__PD_STAT2__
cpu  180 0 90 1700 0 0 0 0 0 0
__PD_NET2__
    lo: 200 2 0 0 0 0 0 0 200 2 0 0 0 0 0 0
  eth0: 3000 30 0 0 0 0 0 0 900 20 0 0 0 0 0 0
docker0: 80000 80 0 0 0 0 0 0 70000 70 0 0 0 0 0 0
"#;

    #[test]
    fn parses_live_linux_metrics() {
        let snapshot = parse_snapshot(SAMPLE, 42).expect("snapshot");
        assert_eq!(snapshot.cpu_percent, 12.4);
        assert_eq!(snapshot.cpu_cores, 8);
        assert_eq!(snapshot.load_average, "0.82 / 0.74 / 0.61");
        assert_eq!(snapshot.memory_total_bytes, 16384000 * 1024);
        assert_eq!(snapshot.memory_used_bytes, (16384000u64 - 5242880) * 1024);
        assert_eq!(snapshot.memory_percent, 68.0);
        assert_eq!(snapshot.disk_percent, 55.0);
        assert_eq!(snapshot.disk_used_bytes, 46170898 * 1024);
        assert_eq!(snapshot.disk_total_bytes, 83886080 * 1024);
        assert_eq!(snapshot.network_rx_bytes_per_sec, 2000.0);
        assert_eq!(snapshot.network_tx_bytes_per_sec, 400.0);
        assert_eq!(snapshot.uptime_seconds, 3_628_800);
        assert_eq!(snapshot.duration_ms, 42);
        assert_eq!(snapshot.disks.len(), 2);
        assert_eq!(snapshot.disks[0].mount, "/");
        assert_eq!(snapshot.processes.len(), 3);
        assert_eq!(snapshot.processes[0].name, "node");
        assert_eq!(snapshot.processes[0].state, "sleeping");
        assert_eq!(snapshot.processes[1].user, "postgres");
    }

    #[test]
    fn rejects_missing_proc_samples() {
        let error = parse_snapshot("__PD_MEM__\nMemTotal: 1 kB\n", 1).unwrap_err();
        assert!(error.contains("/proc/stat"));
    }

    #[test]
    fn tolerates_missing_optional_sections() {
        let minimal = "__PD_STAT1__\ncpu 1 0 1 1\n__PD_STAT2__\ncpu 2 0 2 2\n__PD_MEM__\nMemTotal: 1 kB\nMemAvailable: 0 kB\n";
        let snapshot = parse_snapshot(minimal, 1).expect("snapshot");
        assert_eq!(snapshot.cpu_cores, 0);
        assert_eq!(snapshot.load_average, "—");
        assert_eq!(snapshot.processes.len(), 0);
        assert_eq!(snapshot.disks.len(), 0);
    }
}
