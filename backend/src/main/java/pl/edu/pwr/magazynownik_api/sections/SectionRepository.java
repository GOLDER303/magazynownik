package pl.edu.pwr.magazynownik_api.sections;

import org.springframework.data.jpa.repository.JpaRepository;

public interface SectionRepository extends JpaRepository<Section, Integer> {
    boolean existsByParentSection_Id(Integer parentSectionId);

    boolean existsBySectionType_IdAndParentSection_SectionType_Id(Integer childTypeId, Integer parentTypeId);
}