use thiserror::Error;

#[derive(Debug, Error, PartialEq)]
pub enum FeatureGateError {
    #[error("Initialization failed: {0}")]
    InitializationFailed(String),
    #[error("Evaluation failed: {0}")]
    EvaluationFailed(String),
    #[error("Config deserialization failed: {0}")]
    ConfigDeserializationFailed(String),
    #[error("Provider not initialized")]
    ProviderNotInitialized,
    #[error("Shutdown failed: {0}")]
    Shutdown(String),
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats_initialization_failed() {
        let err = FeatureGateError::InitializationFailed("bad config".into());
        assert_eq!(err.to_string(), "Initialization failed: bad config");
    }

    #[test]
    fn formats_evaluation_failed() {
        let err = FeatureGateError::EvaluationFailed("timeout".into());
        assert_eq!(err.to_string(), "Evaluation failed: timeout");
    }

    #[test]
    fn formats_config_deserialization_failed() {
        let err = FeatureGateError::ConfigDeserializationFailed("missing field".into());
        assert_eq!(
            err.to_string(),
            "Config deserialization failed: missing field"
        );
    }

    #[test]
    fn formats_provider_not_initialized() {
        let err = FeatureGateError::ProviderNotInitialized;
        assert_eq!(err.to_string(), "Provider not initialized");
    }

    #[test]
    fn formats_shutdown_with_empty_message() {
        let err = FeatureGateError::Shutdown(String::new());
        assert_eq!(err.to_string(), "Shutdown failed: ");
    }
}
