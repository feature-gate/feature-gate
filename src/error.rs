use thiserror::Error;

#[derive(Debug, Error)]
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
