"""Objetivos de utilidad y promociones locales."""
from alembic import op
import sqlalchemy as sa

revision = "010"
down_revision = "009"


def upgrade():
    for tabla in ("business", "products"):
        op.add_column(tabla, sa.Column("pricing", sa.JSON(), nullable=True))
    op.create_table("ofertas",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("datos", sa.JSON(), nullable=False),
        sa.Column("autor", sa.String(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False))


def downgrade():
    op.drop_table("ofertas")
    for tabla in ("business", "products"):
        op.drop_column(tabla, "pricing")
