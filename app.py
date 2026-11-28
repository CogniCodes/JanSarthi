import streamlit as st
from voice_ai import process_audio

st.title("🎙️ Bharat Voice AI")
st.write("Speak in your regional language (Hindi, Tamil, Telugu, Bengali, Marathi, English) and share your **age, income, state, and occupation**.")

# Built-in browser microphone recorder
audio_value = st.audio_input("Tap the mic and speak")

if audio_value:
    with open("user_input.wav", "wb") as f:
        f.write(audio_value.read())

    with st.spinner("Listening, extracting details, and generating voice reply..."):
        result = process_audio("user_input.wav")
        data = result["data"]

    st.subheader("🗣️ What You Said")
    st.info(f"**Transcript ({data['language_code']}):** {data['transcript']}")

    st.subheader("📋 Extracted Structured Data")
    st.json({
        "age": data["age"],
        "income": data["income"],
        "state": data["state"],
        "occupation": data["occupation"],
        "is_complete": data["is_complete"]
    })

    st.subheader("🔊 Spoken Response")
    st.success(data["reply_message"])
    st.audio(result["audio_path"], autoplay=True)