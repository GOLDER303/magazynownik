package pl.edu.pwr.magazynownik_api.sections;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;

@Getter
@Entity
@Table(name = "sections")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Section {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_section_id")
    @Setter
    private Section parentSection;

    @Size(max = 100)
    @NotNull
    @Column(name = "section_name", nullable = false, length = 100)
    @Setter
    private String sectionName;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "section_type_id", nullable = false)
    @Setter
    private SectionType sectionType;

    @NotNull
    @ColumnDefault("true")
    @Column(name = "is_active", nullable = false)
    @Setter
    private Boolean isActive;

    public Section(Section parentSection, String sectionName, SectionType sectionType, Boolean isActive) {
        this.parentSection = parentSection;
        this.sectionName = sectionName;
        this.sectionType = sectionType;
        this.isActive = isActive == null || isActive;
    }
}