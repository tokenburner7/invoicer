import re


def sanitize_filename(value: str, fallback: str = "document") -> str:
    cleaned = re.sub(r"[^\w.\-]", "_", value.strip())
    return cleaned or fallback


def sanitize_email_header(value: str, max_length: int = 200) -> str:
    single_line = value.replace("\r", " ").replace("\n", " ").strip()
    return single_line[:max_length]