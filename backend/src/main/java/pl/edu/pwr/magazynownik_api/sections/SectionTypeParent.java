package pl.edu.pwr.magazynownik_api.sections;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "sections_types_parents")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SectionTypeParent {
    @EmbeddedId
    private SectionTypeParentId id;

    public SectionTypeParent(Integer childTypeId, Integer parentTypeId) {
        this.id = new SectionTypeParentId(childTypeId, parentTypeId);
    }
}