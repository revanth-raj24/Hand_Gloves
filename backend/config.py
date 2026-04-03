import os


class Settings:
    host: str = os.getenv("GLOVE_HOST", "0.0.0.0")
    port: int = int(os.getenv("GLOVE_PORT", "8000"))
    buffer_size: int = int(os.getenv("GLOVE_BUFFER_SIZE", "100"))
    rate_limit_per_second: float = float(os.getenv("GLOVE_RATE_LIMIT", "20.0"))


settings = Settings()
