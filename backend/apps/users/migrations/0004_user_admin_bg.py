from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0003_address_is_deleted'),
    ]

    operations = [
        migrations.AddField(
            model_name='user',
            name='admin_bg_url',
            field=models.TextField(blank=True, null=True),
        ),
    ]
