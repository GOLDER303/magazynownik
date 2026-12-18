package pl.edu.pwr.magazynownik_api.items;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.enums.ItemKind;
import pl.edu.pwr.magazynownik_api.items.dtos.ItemRequestDTO;
import pl.edu.pwr.magazynownik_api.sections.Section;
import pl.edu.pwr.magazynownik_api.sections.SectionRepository;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ItemServiceTest {
    @Mock
    private ItemRepository itemRepository;

    @Mock
    private ItemModelRepository itemModelRepository;

    @Mock
    private SectionRepository sectionRepository;

    @InjectMocks
    private ItemService itemService;

    @Test
    void createRejectsSerializableItemWithoutSerialNumber() {
        ItemModel itemModel = new ItemModel(null, "Tool", "T", ItemKind.serializable, null, null, null, true);
        Section section = new Section(null, "Main", null, true);
        when(itemModelRepository.findById(1)).thenReturn(Optional.of(itemModel));
        when(sectionRepository.findById(2)).thenReturn(Optional.of(section));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> itemService.create(new ItemRequestDTO(1, 2, null, BigDecimal.ONE, true)));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(itemRepository, never()).saveAndFlush(org.mockito.ArgumentMatchers.any());
    }
}