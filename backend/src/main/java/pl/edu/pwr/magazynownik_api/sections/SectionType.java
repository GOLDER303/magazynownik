package pl.edu.pwr.magazynownik_api.sections;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;

@Getter
@Entity
@Table(name = "section_types", uniqueConstraints = @UniqueConstraint(name = "uq_section_type_code", columnNames = "code"))
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SectionType {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @Size(max = 30)
    @NotNull
    @Column(name = "code", nullable = false, length = 30)
    @Setter
    private String code;

    @Size(max = 80)
    @NotNull
    @Column(name = "name", nullable = false, length = 80)
    @Setter
    private String name;

    @NotNull
    @ColumnDefault("false")
    @Column(name = "can_be_root", nullable = false)
    @Setter
    private Boolean canBeRoot;

    @NotNull
    @ColumnDefault("true")
    @Column(name = "is_active", nullable = false)
    @Setter
    private Boolean isActive;

    public SectionType(String code, String name, Boolean canBeRoot, Boolean isActive) {
        this.code = code;
        this.name = name;
        this.canBeRoot = canBeRoot != null && canBeRoot;
        this.isActive = isActive == null || isActive;
    }
}