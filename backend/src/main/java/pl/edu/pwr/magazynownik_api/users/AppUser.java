package pl.edu.pwr.magazynownik_api.users;


import jakarta.annotation.Nullable;
import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.ColumnDefault;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import pl.edu.pwr.magazynownik_api.addresses.Address;
import pl.edu.pwr.magazynownik_api.enums.UserType;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Locale;

@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Entity
@Table(name = "app_users")
public class AppUser implements UserDetails {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Integer id;

    @Size(max = 50)
    @NotNull
    @Column(name = "login", nullable = false, length = 50)
    @Setter
    private String login;

    @Column(name = "password_hash", nullable = false)
    @Setter
    private String passwordHash;

    @Size(max = 80)
    @NotNull
    @Column(name = "first_name", nullable = false, length = 80)
    @Setter
    private String firstName;

    @Size(max = 80)
    @Column(name = "second_name", length = 80)
    @Setter
    private String secondName;

    @Size(max = 80)
    @NotNull
    @Column(name = "last_name", nullable = false, length = 80)
    @Setter
    private String lastName;

    @Size(max = 20)
    @Column(name = "contact_number", length = 20)
    @Setter
    private String contactNumber;

    @NotNull
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "address_id", nullable = false)
    @Setter
    private Address address;

    @NotNull
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.NAMED_ENUM)
    @Column(name = "user_type", nullable = false)
    @Setter
    private UserType userType;

    @NotNull
    @ColumnDefault("true")
    @Column(name = "is_active", nullable = false)
    @Setter
    private Boolean isActive;

    @NotNull
    @ColumnDefault("now()")
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    public AppUser(String login, String passwordHash, String firstName, String secondName, String lastName,
                   String contactNumber, Address address, UserType userType, Boolean isActive, Instant createdAt) {
        this.login = login;
        this.passwordHash = passwordHash;
        this.firstName = firstName;
        this.secondName = secondName;
        this.lastName = lastName;
        this.contactNumber = contactNumber;
        this.address = address;
        this.userType = userType;
        this.isActive = isActive == null || isActive;
        this.createdAt = createdAt == null ? Instant.now() : createdAt;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority("ROLE_" + userType.name().toUpperCase(Locale.ROOT)));
    }

    @Override
    public @Nullable String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return login;
    }

    @Override
    public boolean isEnabled() {
        return Boolean.TRUE.equals(isActive);
    }
}