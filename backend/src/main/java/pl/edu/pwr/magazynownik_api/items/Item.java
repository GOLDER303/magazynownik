package pl.edu.pwr.magazynownik_api.items;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;
import pl.edu.pwr.magazynownik_api.sections.Section;

import java.math.BigDecimal;
import java.time.Instant;

@Getter
@Entity
@Table(name = "items")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Item {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "item_model_id", nullable = false)
    @Setter
    private ItemModel itemModel;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "section_id", nullable = false)
    @Setter
    private Section section;

    @Size(max = 100)
    @Column(name = "serial_number", length = 100)
    @Setter
    private String serialNumber;

    @NotNull
    @DecimalMin("0.000")
    @Digits(integer = 9, fraction = 3)
    @ColumnDefault("0")
    @Column(name = "quantity", nullable = false, precision = 12, scale = 3)
    @Setter
    private BigDecimal quantity;

    @NotNull
    @ColumnDefault("true")
    @Column(name = "is_active", nullable = false)
    @Setter
    private Boolean isActive;

    @Version
    @Column(name = "version", nullable = false)
    private Long version;

    @NotNull
    @ColumnDefault("now()")
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public Item(ItemModel itemModel, Section section, String serialNumber, BigDecimal quantity, Boolean isActive) {
        this.itemModel = itemModel;
        this.section = section;
        this.serialNumber = serialNumber;
        this.quantity = quantity == null ? BigDecimal.ZERO : quantity;
        this.isActive = isActive == null || isActive;
        this.version = 0L;
        this.createdAt = Instant.now();
    }
}