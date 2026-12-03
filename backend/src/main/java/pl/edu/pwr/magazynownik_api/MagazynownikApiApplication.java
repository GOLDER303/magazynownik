package pl.edu.pwr.magazynownik_api;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import pl.edu.pwr.magazynownik_api.config.RsaKeyProperties;

@EnableConfigurationProperties(RsaKeyProperties.class)
@SpringBootApplication
public class MagazynownikApiApplication {

	public static void main(String[] args) {
		SpringApplication.run(MagazynownikApiApplication.class, args);
	}

}
