from datetime import time

from sqlalchemy import Boolean, Numeric, String, Time
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class User(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "users"

    # Core identity
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)

    # Preferences
    currency: Mapped[str] = mapped_column(String(10), nullable=False, default="PKR")

    # Onboarding data (filled on first login)
    initial_savings: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False, default=0)
    nisab_standard: Mapped[str] = mapped_column(String(10), nullable=False, default="gold")  # "gold" | "silver"
    onboarding_complete: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    # Zakat tracking
    last_zakat_paid_date: Mapped[str | None] = mapped_column(String(20), nullable=True)
    last_zakat_paid_amount: Mapped[float] = mapped_column(Numeric(14, 2), nullable=False, default=0)

    # Daily reminder
    reminder_time: Mapped[time] = mapped_column(Time, nullable=False, default=time(21, 0))  # 9 PM

    # Web Push subscription (the full JSON object from the browser)
    push_subscription: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    def __repr__(self) -> str:
        return f"<User id={self.id} email={self.email}>"
