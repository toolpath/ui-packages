from enum import Enum


class MeasuredFeatureState(str, Enum):
    MEASURED = "measured"
    PENDING = "pending"
    REFUSED = "refused"

    def __str__(self) -> str:
        return str(self.value)
