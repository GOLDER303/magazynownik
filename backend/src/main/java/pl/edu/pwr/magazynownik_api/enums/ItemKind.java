package pl.edu.pwr.magazynownik_api.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(
        description = "Item classification: serializable items are individually tracked; returnable items are returned after use; consumable items are consumed."
)
public enum ItemKind {
    serializable, returnable, consumable
}