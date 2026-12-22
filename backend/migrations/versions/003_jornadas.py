from alembic import op
import sqlalchemy as sa

revision = "003"
down_revision = "002"


def upgrade():
    def col(name, kind=sa.String, **kw):
        return sa.Column(name, kind, nullable=False, **kw)
    op.create_table("shifts", col("id",sa.Integer,primary_key=True),
        col("opened"), col("actor"), col("day"), sa.Column("opening",sa.Integer),
        col("active",sa.Boolean), col("version",sa.Integer))
    op.create_table("customers", col("id",sa.Integer,primary_key=True),
        col("name"), col("phone"), col("ceiling",sa.Integer), col("balance",sa.Integer),
        col("enabled",sa.Boolean),col("due",sa.Integer))
    op.create_table("cash_events", col("id",sa.Integer,primary_key=True),
        col("shift_id",sa.Integer), col("kind"), col("actor"), col("created"),
        col("data",sa.JSON), sa.Column("customer_id",sa.Integer))
    op.create_index("ix_cash_events_shift_id","cash_events",["shift_id"])
    op.add_column("products",sa.Column("cost",sa.Integer))
    op.add_column("products",sa.Column("minimum",sa.Integer,nullable=False,server_default="3"))
    op.add_column("sales",sa.Column("shift_id",sa.Integer))
    op.add_column("sales",sa.Column("cost",sa.Integer))
    op.create_index("ix_sales_shift_id","sales",["shift_id"])


def downgrade():
    raise RuntimeError("Restaura la copia previa a la migración en otro perfil.")
