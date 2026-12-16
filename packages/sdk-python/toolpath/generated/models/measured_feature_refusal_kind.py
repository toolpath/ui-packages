from enum import Enum


class MeasuredFeatureRefusalKind(str, Enum):
    INVALIDARGUMENT = "InvalidArgument"
    PREPARATIONMISMATCH = "PreparationMismatch"
    READSASNOTHING = "ReadsAsNothing"
    REFUSEDTYPE = "RefusedType"
    UNMEASURED = "Unmeasured"
    UNPREPAREDDIRECTION = "UnpreparedDirection"
    UNRESOLVED = "Unresolved"
    WITHHELDREGIONS = "WithheldRegions"

    def __str__(self) -> str:
        return str(self.value)
