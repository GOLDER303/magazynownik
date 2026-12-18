package pl.edu.pwr.magazynownik_api.users;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import pl.edu.pwr.magazynownik_api.addresses.Address;
import pl.edu.pwr.magazynownik_api.addresses.AddressRepository;
import pl.edu.pwr.magazynownik_api.enums.UserType;
import pl.edu.pwr.magazynownik_api.users.dtos.UserRequestDTO;
import pl.edu.pwr.magazynownik_api.users.dtos.UserResponseDTO;

import java.util.Arrays;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppUserServiceTest {
    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private AddressRepository addressRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private AppUserService appUserService;

    @Test
    void createHashesPasswordAndDoesNotExposeHash() {
        Address address = new Address(null, "12345", null, "10", null);
        when(appUserRepository.existsByLogin("worker1")).thenReturn(false);
        when(addressRepository.findById(7)).thenReturn(Optional.of(address));
        when(passwordEncoder.encode("secret123")).thenReturn("encoded-secret");
        when(appUserRepository.saveAndFlush(any(AppUser.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponseDTO response = appUserService.create(new UserRequestDTO("worker1", "secret123", "Alex", null,
                "Worker", null, 7, UserType.worker, true));

        verify(passwordEncoder).encode("secret123");
        assertEquals("worker1", response.login());
        assertFalse(Arrays.stream(UserResponseDTO.class.getRecordComponents())
                .anyMatch(component -> component.getName().toLowerCase().contains("password")));
    }
}