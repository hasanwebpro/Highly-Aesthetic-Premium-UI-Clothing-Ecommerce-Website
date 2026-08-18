from django.urls import path
from . import views

urlpatterns = [
    path('tracks/',                 views.TrackListView.as_view(),     name='track-list'),
    path('tracks/<int:pk>/',        views.TrackDetailView.as_view(),   name='track-detail'),
    path('tracks/<int:pk>/activate/', views.TrackActivateView.as_view(), name='track-activate'),
    path('tracks/upload/',          views.TrackUploadView.as_view(),   name='track-upload'),
    path('active/',                 views.ActiveTrackView.as_view(),   name='track-active'),
]
