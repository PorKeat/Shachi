use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
};

pub const PASSWORD_ENV: &str = "SHACHI_SSH_PASSWORD";

const SCRIPT: &str = "#!/bin/sh\nprintf '%s\\n' \"$SHACHI_SSH_PASSWORD\"\n";

pub struct AskpassFile {
    path: PathBuf,
}

impl AskpassFile {
    pub fn create() -> Result<Self, String> {
        let mut file = tempfile::Builder::new()
            .prefix("shachi-askpass-")
            .suffix(".sh")
            .tempfile()
            .map_err(|error| format!("Could not prepare SSH askpass: {error}"))?;
        file.write_all(SCRIPT.as_bytes())
            .map_err(|error| format!("Could not write SSH askpass: {error}"))?;
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            fs::set_permissions(file.path(), fs::Permissions::from_mode(0o700))
                .map_err(|error| format!("Could not secure SSH askpass: {error}"))?;
        }
        let path = file
            .into_temp_path()
            .keep()
            .map_err(|error| format!("Could not keep SSH askpass: {error}"))?;
        Ok(Self { path })
    }

    pub fn path(&self) -> &Path {
        &self.path
    }
}

impl Drop for AskpassFile {
    fn drop(&mut self) {
        let _ = fs::remove_file(&self.path);
    }
}
