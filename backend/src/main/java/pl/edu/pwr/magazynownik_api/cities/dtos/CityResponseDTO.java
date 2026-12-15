package pl.edu.pwr.magazynownik_api.cities.dtos;

import io.swagger.v3.oas.annotations.media.Schema;
import pl.edu.pwr.magazynownik_api.countries.dtos.CountryResponseDTO;

@Schema(
        name = "CityResponse",
        description = "City returned by the API."
)
public record CityResponseDTO(

        @Schema(
                description = "City identifier.",
                example = "1"
        )
        Integer id,

        @Schema(
                description = "Country associated with the city."
        )
        CountryResponseDTO country,

        @Schema(
                description = "City name.",
                example = "Wroclaw"
        )
        String name

) {
}