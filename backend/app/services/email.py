import smtplib
from email.mime.application import MIMEApplication
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.config import settings


class EmailNotConfiguredError(Exception):
    pass


def smtp_configured() -> bool:
    return bool(settings.smtp_host and settings.smtp_from)


def send_email(
    to_email: str,
    subject: str,
    body: str,
    attachment: tuple[str, bytes, str] | None = None,
) -> None:
    if not smtp_configured():
        raise EmailNotConfiguredError("SMTP is not configured")

    message = MIMEMultipart()
    message["From"] = settings.smtp_from
    message["To"] = to_email
    message["Subject"] = subject
    message.attach(MIMEText(body, "plain"))

    if attachment:
        filename, content, mime_type = attachment
        part = MIMEApplication(content, _subtype=mime_type.split("/")[-1])
        part.add_header("Content-Disposition", "attachment", filename=filename)
        message.attach(part)

    with smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=30) as server:
        if settings.smtp_tls:
            server.starttls()
        if settings.smtp_user:
            server.login(settings.smtp_user, settings.smtp_password)
        server.sendmail(settings.smtp_from, [to_email], message.as_string())