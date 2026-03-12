from django.db import models
from django.contrib.auth.models import User

class Word(models.Model):
    text = models.CharField(max_length=100, unique=True, verbose_name="Слово")
    is_active = models.BooleanField(default=False, verbose_name="Активное слово")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.text

class GameSession(models.Model):
    word = models.ForeignKey(Word, on_delete=models.CASCADE, verbose_name="Слово")
    start_time = models.DateTimeField(auto_now_add=True)
    end_time = models.DateTimeField(null=True, blank=True)
    winner = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="won_games")

    def __str__(self):
        return f"Игра: {self.word.text} ({self.start_time})"

class Score(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="scores")
    points = models.IntegerField(default=0, verbose_name="Очки")
    game_session = models.ForeignKey(GameSession, on_delete=models.CASCADE, related_name="game_scores")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-points']

    def __str__(self):
        return f"{self.user.username}: {self.points}"
