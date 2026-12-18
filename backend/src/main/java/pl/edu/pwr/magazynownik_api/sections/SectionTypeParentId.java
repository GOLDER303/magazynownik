package pl.edu.pwr.magazynownik_api.sections;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.util.Objects;

@Getter
@Embeddable
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SectionTypeParentId implements Serializable {
    @Column(name = "child_type_id", nullable = false)
    private Integer childTypeId;

    @Column(name = "parent_type_id", nullable = false)
    private Integer parentTypeId;

    public SectionTypeParentId(Integer childTypeId, Integer parentTypeId) {
        this.childTypeId = childTypeId;
        this.parentTypeId = parentTypeId;
    }

    @Override
    public boolean equals(Object object) {
        if (this == object) {
            return true;
        }
        if (!(object instanceof SectionTypeParentId that)) {
            return false;
        }
        return Objects.equals(childTypeId, that.childTypeId) && Objects.equals(parentTypeId, that.parentTypeId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(childTypeId, parentTypeId);
    }
}