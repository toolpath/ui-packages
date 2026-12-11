from enum import Enum


class PlanSpecSetupsItemWorkholding(str, Enum):
    SYNTHETICVISE = "syntheticVise"
    THINAIR = "thinAir"
    VACUUMTABLE = "vacuumTable"

    def __str__(self) -> str:
        return str(self.value)
