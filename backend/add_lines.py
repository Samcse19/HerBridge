import json
data = json.load(open("translations.json", encoding="utf-8"))
data["ta"].update({
    "Enter 4 digits": "4 இலக்கங்களை உள்ளிடவும்",
    "Wrong PIN": "தவறான PIN",
    "Too many tries. Wait 60 seconds.": "அதிக முயற்சிகள். 60 வினாடிகள் காத்திருக்கவும்.",
    "Privacy: your PIN is stored as a hash. File contents and account details are encrypted. Voice typing sends your speech to your browser's speech service. Use sample data only.":
    "தனியுரிமை: உங்கள் PIN ஹாஷ் வடிவில் சேமிக்கப்படுகிறது. கோப்புகளின் உள்ளடக்கமும் கணக்கு விவரங்களும் குறியாக்கம் செய்யப்படுகின்றன. குரல் தட்டச்சு உங்கள் பேச்சை உங்கள் உலாவியின் பேச்சு சேவைக்கு அனுப்புகிறது. மாதிரித் தரவை மட்டும் பயன்படுத்தவும்.",
})
json.dump(data, open("translations.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
print("Added")