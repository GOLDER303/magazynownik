package pl.edu.pwr.magazynownik_api;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class ApiDocumentationTest {
    @Autowired
    private WebApplicationContext webApplicationContext;

    @Test
    void openApiContainsNewApiRoutes() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();

        mockMvc.perform(get("/v3/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paths['/users'].get").exists())
                .andExpect(jsonPath("$.paths['/sections'].get").exists())
                .andExpect(jsonPath("$.paths['/section-type-parent-pairs'].post").exists())
                .andExpect(jsonPath("$.paths['/items'].get").exists())
                .andExpect(jsonPath("$.paths['/loans'].get").exists())
                .andExpect(jsonPath("$.paths['/loans/{loanId}/returns'].post").exists())
                .andExpect(jsonPath("$.paths['/reports/available-stock'].get").exists())
                .andExpect(jsonPath("$.paths['/reports/overdue-loans'].get").exists())
                .andExpect(jsonPath("$.paths['/reports/low-stock-alerts'].get").exists())
                .andExpect(jsonPath("$.paths['/reports/section-tree'].get").exists());
    }
}