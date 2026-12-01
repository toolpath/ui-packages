from enum import Enum


class PlanSpecRegionThreadingItemThreadingType0SpecSide(str, Enum):
    EXTERNAL = "External"
    INTERNAL = "Internal"

    def __str__(self) -> str:
        return str(self.value)
