from django.urls import path
from . import views

urlpatterns = [
    path('register/', views.register, name='register'),
    path('login/', views.login, name='login'),
    path('leaderboard/', views.leaderboard, name='leaderboard'),
    path('rooms/', views.get_rooms, name='get_rooms'),
]
