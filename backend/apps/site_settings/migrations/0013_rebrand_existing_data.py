"""
Carry an existing install over to the Bukhari’s brand. Only values still equal
to the old shipped defaults are changed, so anything the admin customised stays.
"""
import re

from django.db import migrations

OLD_TO_NEW = {
    'store_name': ('VOGUE', 'Bukhari’s'),
    'support_email': ('support@vogue.pk', 'support@bukharis.pk'),
    'support_phone': ('+92 42 111 VOGUE (86483)', '+92 42 111 86483'),
    'footer_privacy_url': ('#', '/privacy'),
    'footer_terms_url': ('#', '/terms'),
    'footer_cookie_url': ('#', '/privacy'),
}


def rebrand(apps, schema_editor):
    SiteSettings = apps.get_model('site_settings', 'SiteSettings')
    for field, (old, new) in OLD_TO_NEW.items():
        SiteSettings.objects.filter(**{field: old}).update(**{field: new})
    apps.get_model('products', 'Product').objects.filter(brand__iexact='vogue').update(brand='Bukhari’s')
    for review in apps.get_model('reviews', 'Review').objects.filter(body__icontains='vogue'):
        review.body = re.sub('vogue', 'Bukhari’s', review.body, flags=re.IGNORECASE)
        review.save(update_fields=['body'])


class Migration(migrations.Migration):

    dependencies = [('site_settings', '0012_rebrand_bukharis_defaults'), ('products', '__first__'), ('reviews', '__first__')]

    operations = [migrations.RunPython(rebrand, migrations.RunPython.noop)]
