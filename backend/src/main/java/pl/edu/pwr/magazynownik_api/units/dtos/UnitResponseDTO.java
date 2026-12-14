package pl.edu.pwr.magazynownik_api.units.dtos;

public record UnitResponseDTO(Integer id, String symbol, String name, Boolean allowsFraction, Boolean isActive) {
}