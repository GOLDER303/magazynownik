package pl.edu.pwr.magazynownik_api.users;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.addresses.Address;
import pl.edu.pwr.magazynownik_api.addresses.AddressRepository;
import pl.edu.pwr.magazynownik_api.users.dtos.UserPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.users.dtos.UserRequestDTO;
import pl.edu.pwr.magazynownik_api.users.dtos.UserResponseDTO;

import java.util.List;

@Service
public class AppUserService {
    private final AppUserRepository appUserRepository;
    private final AddressRepository addressRepository;
    private final PasswordEncoder passwordEncoder;

    public AppUserService(AppUserRepository appUserRepository, AddressRepository addressRepository, PasswordEncoder passwordEncoder) {
        this.appUserRepository = appUserRepository;
        this.addressRepository = addressRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UserResponseDTO> getAll() {
        return appUserRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public UserResponseDTO getById(Integer id) {
        return toResponse(findUser(id));
    }

    @Transactional
    public UserResponseDTO create(UserRequestDTO request) {
        if (appUserRepository.existsByLogin(request.login())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "User login already exists");
        }

        AppUser appUser = new AppUser(request.login(), passwordEncoder.encode(request.password()), request.firstName(),
                request.secondName(), request.lastName(), request.contactNumber(), findAddress(request.addressId()),
                request.userType(), request.isActive(), null);

        return saveAndMap(appUser);
    }

    @Transactional
    public UserResponseDTO update(Integer id, UserPatchRequestDTO request) {
        AppUser appUser = findUser(id);

        if (request.login() != null) {
            if (appUserRepository.existsByLoginAndIdNot(request.login(), id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "User login already exists");
            }
            appUser.setLogin(request.login());
        }
        if (request.password() != null) {
            appUser.setPasswordHash(passwordEncoder.encode(request.password()));
        }
        if (request.firstName() != null) {
            appUser.setFirstName(request.firstName());
        }
        if (request.secondName() != null) {
            appUser.setSecondName(request.secondName());
        }
        if (request.lastName() != null) {
            appUser.setLastName(request.lastName());
        }
        if (request.contactNumber() != null) {
            appUser.setContactNumber(request.contactNumber());
        }
        if (request.addressId() != null) {
            appUser.setAddress(findAddress(request.addressId()));
        }
        if (request.userType() != null) {
            appUser.setUserType(request.userType());
        }
        if (request.isActive() != null) {
            appUser.setIsActive(request.isActive());
        }

        return saveAndMap(appUser);
    }

    @Transactional
    public void delete(Integer id) {
        AppUser appUser = findUser(id);

        try {
            appUserRepository.delete(appUser);
            appUserRepository.flush();
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "User is referenced by existing data");
        }
    }

    private AppUser findUser(Integer id) {
        return appUserRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private Address findAddress(Integer id) {
        return addressRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Address not found"));
    }

    private UserResponseDTO saveAndMap(AppUser appUser) {
        try {
            return toResponse(appUserRepository.saveAndFlush(appUser));
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "User data conflicts with existing data");
        }
    }

    private UserResponseDTO toResponse(AppUser appUser) {
        return new UserResponseDTO(appUser.getId(), appUser.getLogin(), appUser.getFirstName(), appUser.getSecondName(),
                appUser.getLastName(), appUser.getContactNumber(), appUser.getAddress().getId(), appUser.getUserType(),
                appUser.getIsActive(), appUser.getCreatedAt());
    }
}