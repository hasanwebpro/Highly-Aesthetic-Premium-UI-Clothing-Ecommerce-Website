from django.urls import path
from . import views

urlpatterns = [
    path('',        views.SiteSettingsAdminView.as_view(),  name='site-settings-admin'),
    path('public/', views.PublicSiteSettingsView.as_view(), name='site-settings-public'),

    path('homepage-sections/',        views.HomepageSectionsAdminView.as_view(),  name='homepage-sections-admin'),
    path('homepage-sections/public/', views.PublicHomepageSectionsView.as_view(), name='homepage-sections-public'),

    path('hero-media/',                   views.HeroMediaListView.as_view(),      name='hero-media-list'),
    path('hero-media/<int:pk>/',          views.HeroMediaDetailView.as_view(),    name='hero-media-detail'),
    path('hero-media/<int:pk>/activate/', views.HeroMediaActivateView.as_view(),  name='hero-media-activate'),
    path('hero-media/upload/',            views.HeroMediaUploadView.as_view(),    name='hero-media-upload'),
    path('hero-media/clear-active/',      views.HeroMediaClearActiveView.as_view(), name='hero-media-clear-active'),
    path('hero-media/active/',            views.PublicActiveHeroMediaView.as_view(), name='hero-media-active'),
]
