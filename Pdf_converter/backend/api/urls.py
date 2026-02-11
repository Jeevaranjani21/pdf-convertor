from django.urls import path
from . import views

urlpatterns = [
    path('login/', views.login_user, name='login_user'),
    path('history/', views.get_history, name='get_history'),
    path('preview/', views.get_preview, name='get_preview'),
    path("prepare_result/", views.prepare_result),
    path("download_result/<str:job_id>/<str:filename>", views.download_result),
    path("process/<str:tool_name>/", views.process_tool),
    path("download_zip/<str:job_id>/", views.download_zip),
    path("export/<str:job_id>/word/", views.export_word),
    path("export/<str:job_id>/text/", views.export_text),
    
]