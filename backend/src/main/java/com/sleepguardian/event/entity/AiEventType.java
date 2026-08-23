package com.sleepguardian.event.entity;

public enum AiEventType {
    SLEEP_START("sleep-start"),
    WAKE_UP("wake-up"),
    UNKNOWN_PERSON("unknown-person"),
    CAMERA_OFFLINE("camera-offline"),
    MOVEMENT("movement"),
    FALL("fall"),
    FIGHT("fight"),
    SHOUT("shout");

    private final String value;

    AiEventType(String value) {
        this.value = value;
    }

    public String getValue() {
        return value;
    }

    public static AiEventType fromValue(String value) {
        for (AiEventType type : AiEventType.values()) {
            if (type.value.equalsIgnoreCase(value)) {
                return type;
            }
        }
        throw new IllegalArgumentException("Unknown event type: " + value);
    }
}
