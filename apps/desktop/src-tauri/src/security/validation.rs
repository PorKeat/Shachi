pub fn validate_ssh_target(host: &str, port: u16, user: &str) -> Result<(), String> {
    validate_host(host)?;
    validate_user(user)?;
    if port == 0 {
        return Err("Port must be between 1 and 65535.".to_string());
    }
    Ok(())
}

fn validate_host(host: &str) -> Result<(), String> {
    let host = host.trim();
    if host.is_empty() {
        return Err("Host is required.".to_string());
    }
    if host.len() > 255 {
        return Err("Host is too long.".to_string());
    }
    if host.starts_with('-') {
        return Err("Host must not start with '-'.".to_string());
    }
    if host
        .chars()
        .any(|character| character.is_whitespace() || character.is_control())
    {
        return Err("Host must not contain whitespace or control characters.".to_string());
    }
    if !host.chars().all(|character| {
        character.is_ascii_alphanumeric() || matches!(character, '.' | '-' | '_' | ':' | '[' | ']')
    }) {
        return Err("Host contains unsupported characters.".to_string());
    }
    Ok(())
}

fn validate_user(user: &str) -> Result<(), String> {
    let user = user.trim();
    if user.is_empty() {
        return Err("User is required.".to_string());
    }
    if user.len() > 64 {
        return Err("User is too long.".to_string());
    }
    if user.starts_with('-') {
        return Err("User must not start with '-'.".to_string());
    }
    if user
        .chars()
        .any(|character| character.is_whitespace() || character.is_control())
    {
        return Err("User must not contain whitespace or control characters.".to_string());
    }
    if !user
        .chars()
        .all(|character| character.is_ascii_alphanumeric() || matches!(character, '.' | '-' | '_'))
    {
        return Err("User contains unsupported characters.".to_string());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_regular_targets() {
        assert!(validate_ssh_target("10.24.8.14", 22, "deploy").is_ok());
        assert!(validate_ssh_target("[::1]", 2222, "ops.user").is_ok());
    }

    #[test]
    fn rejects_unsafe_targets() {
        assert!(validate_ssh_target("", 22, "deploy").is_err());
        assert!(validate_ssh_target("-oProxyCommand=bad", 22, "deploy").is_err());
        assert!(validate_ssh_target("host name", 22, "deploy").is_err());
        assert!(validate_ssh_target("host", 0, "deploy").is_err());
        assert!(validate_ssh_target("host", 22, "user@host").is_err());
    }
}
