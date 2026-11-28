import {
  AmazonLogo,
  AppleLogo,
  HardDrives,
  LinuxLogo,
  WindowsLogo,
} from "@/components/ui/icons";
import { cn } from "@/lib/utils";

const DISTRO_ASSETS: Record<string, string> = {
  ubuntu: "/os/ubuntu.svg",
  debian: "/os/debian.svg",
  fedora: "/os/fedora.svg",
  archlinux: "/os/archlinux.svg",
  alpinelinux: "/os/alpinelinux.svg",
  centos: "/os/centos.svg",
  redhat: "/os/redhat.svg",
  rockylinux: "/os/rockylinux.svg",
  opensuse: "/os/opensuse.svg",
  linuxmint: "/os/linuxmint.svg",
  kalilinux: "/os/kalilinux.svg",
  manjaro: "/os/manjaro.svg",
  almalinux: "/os/almalinux.svg",
  gentoo: "/os/gentoo.svg",
  nixos: "/os/nixos.svg",
  raspberrypi: "/os/raspberrypi.svg",
};

const DISTRO_ALIASES: Record<string, string> = {
  ubuntu: "ubuntu",
  debian: "debian",
  fedora: "fedora",
  arch: "archlinux",
  archlinux: "archlinux",
  alpine: "alpinelinux",
  alpinelinux: "alpinelinux",
  centos: "centos",
  redhat: "redhat",
  "red-hat": "redhat",
  rhel: "redhat",
  "red hat": "redhat",
  rocky: "rockylinux",
  rockylinux: "rockylinux",
  alma: "almalinux",
  almalinux: "almalinux",
  "opensuse-leap": "opensuse",
  "opensuse-tumbleweed": "opensuse",
  opensuse: "opensuse",
  suse: "opensuse",
  mint: "linuxmint",
  linuxmint: "linuxmint",
  kali: "kalilinux",
  kalilinux: "kalilinux",
  manjaro: "manjaro",
  gentoo: "gentoo",
  nixos: "nixos",
  raspbian: "raspberrypi",
  raspberrypi: "raspberrypi",
  amazon: "amazon",
  amzn: "amazon",
  macos: "apple",
  darwin: "apple",
  apple: "apple",
  windows: "windows",
  linux: "linux",
};

function normalizeDistro(distro?: string, os?: string) {
  const id = distro?.trim().toLowerCase().replaceAll("_", "-") ?? "";
  if (DISTRO_ALIASES[id]) return DISTRO_ALIASES[id];

  const text = `${id} ${os ?? ""}`.toLowerCase();
  for (const [key, value] of Object.entries(DISTRO_ALIASES)) {
    if (key.length > 2 && text.includes(key)) return value;
  }
  if (text.includes("linux")) return "linux";
  return "unknown";
}

export function OsIcon({
  distro,
  os,
  className,
}: {
  distro?: string;
  os?: string;
  className?: string;
}) {
  const normalized = normalizeDistro(distro, os);
  const asset = DISTRO_ASSETS[normalized];

  if (asset) {
    return (
      <span data-distro={normalized} aria-hidden="true" className="contents">
        <span
          className={cn("block bg-current", className)}
          style={{
            WebkitMaskImage: `url(${asset})`,
            maskImage: `url(${asset})`,
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
            WebkitMaskSize: "contain",
            maskSize: "contain",
          }}
        />
      </span>
    );
  }

  const Icon =
    normalized === "amazon"
      ? AmazonLogo
      : normalized === "apple"
        ? AppleLogo
        : normalized === "windows"
          ? WindowsLogo
          : normalized === "linux"
            ? LinuxLogo
            : HardDrives;

  return (
    <span data-distro={normalized} aria-hidden="true" className="contents">
      <Icon className={className} />
    </span>
  );
}
