package com.sleepguardian.ai.client;

import com.sleepguardian.ai.config.AiServiceConfig;
import com.sleepguardian.ai.dto.*;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AiServiceClient {

    private final RestClient restClient;

    public AiServiceClient(AiServiceConfig config) {
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(config.getTimeout());
        requestFactory.setReadTimeout(config.getTimeout());

        this.restClient = RestClient.builder()
                .baseUrl(config.getBaseUrl())
                .requestFactory(requestFactory)
                .build();
    }

    public boolean registerFace(String aiPersonId, MultipartFile file) {
        try {
            byte[] bytes = file.getBytes();
            ByteArrayResource resource = new ByteArrayResource(bytes) {
                @Override
                public String getFilename() {
                    return file.getOriginalFilename() != null ? file.getOriginalFilename() : "image.jpg";
                }
            };

            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("person_id", aiPersonId);
            body.add("file", resource);

            AiResponse response = restClient.post()
                    .uri("/register-face")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(body)
                    .retrieve()
                    .body(AiResponse.class);

            return response != null && response.isSuccess();
        } catch (Exception e) {
            throw new AiServiceException("Failed to register face with AI Service: " + e.getMessage(), e);
        }
    }

    public AiResponse startCamera(String cameraId, String source) {
        try {
            AiStartCameraRequest request = new AiStartCameraRequest(cameraId, source);
            return restClient.post()
                    .uri("/start-camera")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(AiResponse.class);
        } catch (Exception e) {
            throw new AiServiceException("Failed to start camera with AI Service: " + e.getMessage(), e);
        }
    }

    public AiResponse stopCamera(String cameraId) {
        try {
            AiStopCameraRequest request = new AiStopCameraRequest(cameraId);
            return restClient.post()
                    .uri("/stop-camera")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(request)
                    .retrieve()
                    .body(AiResponse.class);
        } catch (Exception e) {
            throw new AiServiceException("Failed to stop camera with AI Service: " + e.getMessage(), e);
        }
    }

    public AiCameraStatusResponse getCameraStatus(String cameraId) {
        try {
            return restClient.get()
                    .uri("/camera/{camera_id}/status", cameraId)
                    .retrieve()
                    .body(AiCameraStatusResponse.class);
        } catch (Exception e) {
            throw new AiServiceException("Failed to query camera status from AI Service: " + e.getMessage(), e);
        }
    }
}
