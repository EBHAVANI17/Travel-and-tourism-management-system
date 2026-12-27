package com.travvy;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class TravvyApplication {
    public static void main(String[] args) {
        SpringApplication.run(TravvyApplication.class, args);
    }
}
