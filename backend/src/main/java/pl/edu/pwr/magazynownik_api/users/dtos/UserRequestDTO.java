package pl.edu.pwr.magazynownik_api.users.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import pl.edu.pwr.magazynownik_api.enums.UserType;

public record UserRequestDTO(
        @NotBlank @Size(max = 50) String login,
        @NotBlank @Size(min = 8, max = 72) String password,
        @NotBlank @Size(max = 80) String firstName,
        @Size(max = 80) String secondName,
        @NotBlank @Size(max = 80) String lastName,
        @Size(max = 20) String contactNumber,
        @NotNull Integer addressId,
        @NotNull UserType userType,
        Boolean isActive
) {
}
