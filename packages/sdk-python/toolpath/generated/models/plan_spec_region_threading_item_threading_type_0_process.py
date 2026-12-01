from enum import Enum


class PlanSpecRegionThreadingItemThreadingType0Process(str, Enum):
    CUTTAP = "CutTap"
    FORMTAP = "FormTap"
    THREADMILL = "ThreadMill"

    def __str__(self) -> str:
        return str(self.value)
