package pl.edu.pwr.magazynownik_api.items;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import pl.edu.pwr.magazynownik_api.categories.Category;
import pl.edu.pwr.magazynownik_api.enums.ItemKind;
import pl.edu.pwr.magazynownik_api.units.Unit;

import java.math.BigDecimal;

@Getter
@Entity
@Table(name = "item_models", uniqueConstraints = {
        @UniqueConstraint(name = "uq_item_model_name", columnNames = "name"),
        @UniqueConstraint(name = "uq_item_model_short_name", columnNames = "short_name")
})
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ItemModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    @Setter
    private Category category;

    @Size(max = 150)
    @NotNull
    @Column(name = "name", nullable = false, length = 150)
    @Setter
    private String name;

    @Size(max = 50)
    @NotNull
    @Column(name = "short_name", nullable = false, length = 50)
    @Setter
    private String shortName;

    @NotNull
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "kind", nullable = false)
    @Setter
    private ItemKind kind;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "unit_id", nullable = false)
    @Setter
    private Unit unit;

    @NotNull
    @DecimalMin("0.000")
    @Digits(integer = 9, fraction = 3)
    @ColumnDefault("0")
    @Column(name = "min_quantity", nullable = false, precision = 12, scale = 3)
    @Setter
    private BigDecimal minQuantity;

    @Column(name = "description", columnDefinition = "text")
    @Setter
    private String description;

    @NotNull
    @ColumnDefault("true")
    @Column(name = "is_active", nullable = false)
    @Setter
    private Boolean isActive;

    public ItemModel(Category category, String name, String shortName, ItemKind kind, Unit unit,
                     BigDecimal minQuantity, String description, Boolean isActive) {
        this.category = category;
        this.name = name;
        this.shortName = shortName;
        this.kind = kind;
        this.unit = unit;
        this.minQuantity = minQuantity == null ? BigDecimal.ZERO : minQuantity;
        this.description = description;
        this.isActive = isActive == null || isActive;
    }
}