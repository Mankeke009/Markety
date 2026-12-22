from alembic import op
import sqlalchemy as sa

revision = "002"
down_revision = "001"


def upgrade():
    op.add_column("users", sa.Column("active",sa.Boolean(),nullable=False,server_default=sa.true()))
    op.create_table("products",
        sa.Column("id",sa.Integer,primary_key=True),
        sa.Column("code",sa.String,nullable=False,unique=True),
        sa.Column("name",sa.String,nullable=False),
        sa.Column("price",sa.Integer,nullable=False),
        sa.Column("stock",sa.Integer,nullable=False),
        sa.CheckConstraint("price > 0 AND stock >= 0"))
    op.create_table("sales",
        sa.Column("id",sa.Integer,primary_key=True),
        sa.Column("token",sa.String,unique=True,nullable=False),
        sa.Column("cashier",sa.String,nullable=False),
        sa.Column("created",sa.String,nullable=False),
        sa.Column("receipt",sa.JSON,nullable=False),
        sa.Column("void",sa.JSON,nullable=True))
    op.create_table("movements",
        sa.Column("id",sa.Integer,primary_key=True),
        sa.Column("product_id",sa.Integer,sa.ForeignKey("products.id"),nullable=False),
        sa.Column("delta",sa.Integer,nullable=False),
        sa.Column("balance",sa.Integer,nullable=False),
        sa.Column("reason",sa.String,nullable=False),
        sa.Column("actor",sa.String,nullable=False),
        sa.Column("created",sa.String,nullable=False))


def downgrade():
    raise RuntimeError("Para volver a 001 restaura una copia previa en un perfil nuevo.")
