from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import settings

# --- Engine ---
# echo=True logs every SQL statement in development — remove in production
engine = create_async_engine(
    settings.DATABASE_URL,
    echo=settings.APP_ENV == "development",
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True,  # verifies connection health before using it from the pool
)

# --- Session factory ---
# expire_on_commit=False means we can still read attributes after await session.commit()
AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
)


# --- Base class ---
# All SQLAlchemy models inherit from this
class Base(DeclarativeBase):
    pass


# --- FastAPI dependency ---
# Use this in route functions: async def my_route(db: AsyncSession = Depends(get_db))
async def get_db() -> AsyncSession:  # type: ignore[return]
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
