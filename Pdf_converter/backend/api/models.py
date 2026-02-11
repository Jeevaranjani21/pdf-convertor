from django.db import models

class FileLog(models.Model):
    file_name = models.CharField(max_length=255)
    tool_used = models.CharField(max_length=50)
    status = models.CharField(max_length=20, default="Success")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.file_name} ({self.tool_used})"