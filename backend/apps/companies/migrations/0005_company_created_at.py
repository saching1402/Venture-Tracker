import datetime as dt

import django.utils.timezone
from django.db import migrations, models


def backfill(apps, schema_editor):
    """created_at = first 'added' change event, else the first snapshot the company was part of (the initial import)."""
    Company = apps.get_model('companies', 'Company')
    ChangeEvent = apps.get_model('tracking', 'ChangeEvent')
    Snapshot = apps.get_model('tracking', 'Snapshot')
    first_snap = Snapshot.objects.order_by('imported_at').first()
    fallback = first_snap.imported_at if first_snap else None
    added = {}
    for cid, d in ChangeEvent.objects.filter(type='added', company__isnull=False).values_list('company_id', 'date').order_by('date'):
        added.setdefault(cid, d)
    rows = []
    for co in Company.objects.only('id', 'created_at'):
        d = added.get(co.id)
        if d:
            co.created_at = dt.datetime.combine(d, dt.time(12, 0), tzinfo=dt.timezone.utc)
        elif fallback:
            co.created_at = fallback
        else:
            continue
        rows.append(co)
    Company.objects.bulk_update(rows, ['created_at'], batch_size=500)


class Migration(migrations.Migration):
    dependencies = [('companies', '0004_company_investor_sources_and_more'), ('tracking', '0002_initial')]
    operations = [
        migrations.AddField(model_name='company', name='created_at',
                            field=models.DateTimeField(blank=True, db_index=True, default=django.utils.timezone.now, null=True,
                                                       help_text='When the company first entered the tracker')),
        migrations.RunPython(backfill, migrations.RunPython.noop),
    ]
