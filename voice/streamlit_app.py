import streamlit as st

from voice_ai import VOICE_DIR, process_audio

UPLOAD_PATH = VOICE_DIR / "user_input.wav"

st.title("Bharat Voice AI")
st.write(
    "Speak in Hindi, Tamil, Telugu, Bengali, Marathi, or English and share your "
    "age, income, state, and occupation."
)

audio_value = st.audio_input("Tap the mic and speak")

if audio_value:
    UPLOAD_PATH.write_bytes(audio_value.read())
    with st.spinner("Listening, extracting details, and generating a voice reply..."):
        result = process_audio(str(UPLOAD_PATH))
        data = result["data"]

    st.subheader("What you said")
    st.info(f"Transcript ({data['language_code']}): {data['transcript']}")

    st.subheader("Extracted profile")
    st.json({
        "age": data["age"],
        "income": data["income"],
        "state": data["state"],
        "occupation": data["occupation"],
        "is_complete": data["is_complete"],
    })

    st.subheader("Spoken response")
    st.success(data["reply_message"])
    if result.get("audio_path"):
        st.audio(result["audio_path"], autoplay=True)
