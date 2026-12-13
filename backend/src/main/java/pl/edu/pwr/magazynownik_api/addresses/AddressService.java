package pl.edu.pwr.magazynownik_api.addresses;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import pl.edu.pwr.magazynownik_api.addresses.dtos.AddressRequestDTO;
import pl.edu.pwr.magazynownik_api.addresses.dtos.AddressPatchRequestDTO;
import pl.edu.pwr.magazynownik_api.addresses.dtos.AddressResponseDTO;
import pl.edu.pwr.magazynownik_api.cities.dtos.CityResponseDTO;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryResponseDTO;
import pl.edu.pwr.magazynownik_api.cities.City;
import pl.edu.pwr.magazynownik_api.cities.CityRepository;
import pl.edu.pwr.magazynownik_api.countries.Country;
import pl.edu.pwr.magazynownik_api.users.AppUserRepository;

import java.util.List;

@Service
public class AddressService {
    private final AddressRepository addressRepository;
    private final CityRepository cityRepository;
    private final AppUserRepository appUserRepository;

    public AddressService(AddressRepository addressRepository, CityRepository cityRepository, AppUserRepository appUserRepository) {
        this.addressRepository = addressRepository;
        this.cityRepository = cityRepository;
        this.appUserRepository = appUserRepository;
    }

    @Transactional(readOnly = true)
    public List<AddressResponseDTO> getAll() {
        return addressRepository.findAll().stream()
                .map(this::toAddressResponseDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public AddressResponseDTO getById(Integer id) {
        return toAddressResponseDTO(findAddress(id));
    }

    @Transactional
    public AddressResponseDTO create(AddressRequestDTO request) {
        City city = findCity(request.cityId());

        Address address = new Address();

        updateFields(address, request, city);

        return toAddressResponseDTO(addressRepository.saveAndFlush(address));
    }

    @Transactional
    public AddressResponseDTO update(Integer id, AddressPatchRequestDTO request) {
        Address address = findAddress(id);

        if (request.cityId() != null) {
            address.setCity(findCity(request.cityId()));
        }

        if (request.postalCode() != null) {
            address.setPostalCode(request.postalCode());
        }

        if (request.street() != null) {
            address.setStreet(request.street());
        }

        if (request.buildingNumber() != null) {
            address.setBuildingNumber(request.buildingNumber());
        }

        if (request.apartmentNumber() != null) {
            address.setApartmentNumber(request.apartmentNumber());
        }

        return toAddressResponseDTO(addressRepository.saveAndFlush(address));
    }

    @Transactional
    public void delete(Integer id) {
        Address address = findAddress(id);

        if (appUserRepository.existsByAddress_Id(id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Address is referenced by users");
        }

        addressRepository.delete(address);
    }

    private Address findAddress(Integer id) {
        return addressRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Address not found"));
    }

    private City findCity(Integer id) {
        return cityRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "City not found"));
    }

    private void updateFields(Address address, AddressRequestDTO request, City city) {
        address.setCity(city);
        address.setPostalCode(request.postalCode());
        address.setStreet(request.street());
        address.setBuildingNumber(request.buildingNumber());
        address.setApartmentNumber(request.apartmentNumber());
    }

    private AddressResponseDTO toAddressResponseDTO(Address address) {
        City city = address.getCity();
        Country country = city.getCountry();

        CountryResponseDTO countryResponse = new CountryResponseDTO(country.getId(), country.getCode(), country.getName());
        CityResponseDTO cityResponse = new CityResponseDTO(city.getId(), countryResponse, city.getName());

        return new AddressResponseDTO(address.getId(), cityResponse, address.getPostalCode(), address.getStreet(),
                address.getBuildingNumber(), address.getApartmentNumber());
    }
}