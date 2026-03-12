import random

RUSSIAN_ALPHABET = "АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ"

WORDS = [
    "ПРОГРАММИРОВАНИЕ", "ПИТОН", "ДЖАНГО", "ИНТЕРНЕТ", "КОМПЬЮТЕР",
    "АЛГОРИТМ", "БИНАРНЫЙ", "ВИСЕЛИЦА", "РАЗРАБОТКА", "ПРОЕКТ"
]

def get_random_word():
    return random.choice(WORDS)

def get_letter_index(letter):
    return RUSSIAN_ALPHABET.find(letter.upper()) + 1

def get_temperature(guessed_index, target_index):
    """
    ТЗ: если меньше (guessed < target) -> теплые тона
        если больше (guessed > target) -> холодные тона
    """
    if guessed_index < target_index:
        return "warm"  # Нужно больше
    elif guessed_index > target_index:
        return "cold"  # Нужно меньше
    return "correct"
