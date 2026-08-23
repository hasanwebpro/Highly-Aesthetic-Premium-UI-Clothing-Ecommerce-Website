from django.urls import path
from . import views

urlpatterns = [
    path('tracks/',                 views.TrackListView.as_view(),     name='track-list'),
    path('tracks/<int:pk>/',        views.TrackDetailView.as_view(),   name='track-detail'),
    path('tracks/<int:pk>/activate/', views.TrackActivateView.as_view(), name='track-activate'),
    path('tracks/<int:pk>/loop-range/', views.TrackLoopRangeView.as_view(), name='track-loop-range'),
    path('tracks/<int:pk>/rename/', views.TrackRenameView.as_view(), name='track-rename'),
    path('tracks/upload/',          views.TrackUploadView.as_view(),   name='track-upload'),
    path('tracks/clear-active/',    views.TrackClearActiveView.as_view(), name='track-clear-active'),
    path('active/',                 views.ActiveTrackView.as_view(),   name='track-active'),
]
