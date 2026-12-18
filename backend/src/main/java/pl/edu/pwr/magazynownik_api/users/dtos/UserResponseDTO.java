package pl.edu.pwr.magazynownik_api.users.dtos;

import pl.edu.pwr.magazynownik_api.enums.UserType;

import java.time.Instant;

public record UserResponseDTO(
        Integer id,
        String login,
        String firstName,
        String secondName,
        String lastName,
        String contactNumber,
        Integer addressId,
        UserType userType,
        Boolean isActive,
        Instant createdAt
) {
}
