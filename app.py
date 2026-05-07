"""
Enhanced AI Healthcare Chatbot Backend
Flask application with intelligent symptom analysis and condition matching
"""

from flask import Flask, render_template, request, jsonify
from flask_cors import CORS
import os
from PIL import Image
import io
import base64
import json
import logging
from datetime import datetime
import re
import requests
import asyncio
from fastapi_poe.types import ProtocolMessage
from fastapi_poe.client import get_bot_response
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# Initialize Flask app
app = Flask(__name__)
CORS(app)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Configurations
app.config['POE_API_KEY'] = os.environ.get('POE_API_KEY', '')
app.config['POE_BOT_NAME'] = os.environ.get('POE_BOT_NAME', 'Healthcare_Checker')
app.config['POE_VISION_BOT_NAME'] = os.environ.get('POE_VISION_BOT_NAME', 'Claude-3-Haiku')
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max file size







@app.route('/')
def index():
    """Serve the main chatbot interface"""
    return render_template('index.html')

@app.route('/api/chat', methods=['POST'])
def chat():
    """Handle chat messages and return AI responses with conversation history support.
    Uses Poe API for all non-emergency messages."""
    try:
        data = request.get_json()
        user_message = data.get('message', '').strip()
        conversation_history = data.get('history', [])
        image_data = data.get('imageData', None)
        
        if not user_message:
            return jsonify({'error': 'No message provided'}), 400
        
        logger.info(f"User message: {user_message}")
        logger.info(f"Has image: {bool(image_data)}")
        logger.info(f"POE_API_KEY exists: {bool(app.config['POE_API_KEY'])}")
        logger.info(f"POE_BOT_NAME: {app.config['POE_BOT_NAME']}")
        
        # Check for emergency keywords (handle locally for safety)
        if is_emergency(user_message):
            response = generate_emergency_response()
            return jsonify({'response': response, 'timestamp': datetime.now().isoformat()})
        
        # Use Poe API for everything else
        if not app.config['POE_API_KEY']:
            logger.error("POE_API_KEY is not configured!")
            return jsonify({'error': 'POE_API_KEY not configured'}), 500
        
        try:
            response = asyncio.run(get_poe_response(user_message, conversation_history, image_data))
            if response:
                return jsonify({'response': response, 'timestamp': datetime.now().isoformat()})
            else:
                return jsonify({'error': 'No response from Poe API'}), 500
        except Exception as e:
            logger.error(f"Poe API error: {str(e)}")
            logger.error(f"Error type: {type(e).__name__}")
            import traceback
            logger.error(f"Full traceback:\n{traceback.format_exc()}")
            return jsonify({'error': 'Unable to get response from AI service. Please try again later.'}), 500
            
    except Exception as e:
        logger.error(f"Error in chat endpoint: {str(e)}")
        return jsonify({'error': 'Internal server error'}), 500


async def get_poe_response(user_message, conversation_history, image_data=None):
    """Get response from Poe API using fastapi-poe library.
    
    Args:
        user_message: Current user message
        conversation_history: List of previous messages
        image_data: Optional base64 encoded image data
    
    Returns:
        Response text from Poe API
    """
    try:
        # Import Attachment here to ensure it's available
        from fastapi_poe.types import Attachment
        
        # Limit to last 10 messages to keep context manageable
        recent_history = conversation_history[-10:] if len(conversation_history) > 10 else conversation_history
        messages = []
        
        # Add conversation history
        for msg in recent_history:
            role = "user" if msg.get('role') == 'user' else "bot"
            content = msg.get('content', '')
            if content:
                messages.append(ProtocolMessage(role=role, content=content))
        
        # Determine which bot to use
        bot_name = app.config['POE_BOT_NAME']  # Default: Healthcare_Checker
        
        # If image is present, use vision bot and add medical context
        if image_data:
            bot_name = app.config['POE_VISION_BOT_NAME']  # Switch to Claude-3-Haiku for vision
            logger.info(f"Using vision bot: {bot_name}")
            
            # Add medical context to match Healthcare_Checker's character
            medical_context = """You are a medical AI assistant. When analyzing medical images, provide professional, compassionate guidance similar to a healthcare symptom checker. """
            
            # Enhance message with medical assistant context
            enhanced_message = medical_context + user_message
            
            # Parse base64 data URL
            if 'base64,' in image_data:
                header, encoded = image_data.split('base64,', 1)
                content_type = header.split(':')[1].split(';')[0] if ':' in header else 'image/png'
                
                messages.append(ProtocolMessage(
                    role="user",
                    content=enhanced_message,
                    attachments=[Attachment(
                        url=image_data,
                        content_type=content_type,
                        name="medical_image.png"
                    )]
                ))
            else:
                # Fallback: no attachment
                messages.append(ProtocolMessage(role="user", content=user_message))
        else:
            # Regular message: use Healthcare_Checker
            messages.append(ProtocolMessage(role="user", content=user_message))
        
        # Get response from appropriate bot
        response_text = ""
        async for partial in get_bot_response(
            messages=messages,
            bot_name=bot_name,
            api_key=app.config['POE_API_KEY']
        ):
            response_text += partial.text
        
        return response_text.strip()
    except Exception as e:
        logger.error(f"Error in get_poe_response: {str(e)}")
        raise e


def is_emergency(message):
    """Check if message contains emergency keywords"""
    emergency_keywords = [
        'chest pain', 'difficulty breathing', 'can\'t breathe', 'choking',
        'severe bleeding', 'unconscious', 'suicide', 'overdose',
        'stroke', 'heart attack', 'severe allergic reaction', 'anaphylaxis'
    ]
    message_lower = message.lower()
    return any(keyword in message_lower for keyword in emergency_keywords)



def generate_emergency_response():
    """Generate emergency response for critical symptoms"""
    return """**EMERGENCY ALERT**\n
**CALL 999 IMMEDIATELY**\n
The symptoms you've described may indicate a medical emergency requiring immediate professional attention.\n
**Take action now:**\n• **Call emergency services (999)** - Do not delay\n• Go to the nearest emergency room\n• If possible, have someone drive you or call an ambulance\n• Stay calm and follow emergency operator instructions\n
**Do not:**\n• Drive yourself if experiencing severe symptoms\n• Wait to see if symptoms improve\n• Try to treat this with home remedies\n
**Critical symptoms requiring emergency care:**\n• Chest pain or pressure\n• Difficulty breathing or shortness of breath\n• Severe allergic reactions\n• Signs of stroke (face drooping, arm weakness, speech difficulty)\n• Loss of consciousness\n• Severe bleeding\n• Suspected poisoning or overdose\n
**This chatbot cannot provide emergency medical treatment. Professional medical evaluation is essential.**\n
**If you're not experiencing a true emergency,** please describe your symptoms in more detail for appropriate health guidance."""

# Rest of your existing endpoints (symptom checker, etc.)
@app.route('/api/symptom_checker', methods=['POST'])
def symptom_checker():
    """Process enhanced symptom checker form data"""
    try:
        data = request.get_json()
        symptoms = data.get('symptoms', {})
        
        if not symptoms:
            return jsonify({'error': 'No symptom data provided'}), 400
        
        # Log symptom checker request
        logger.info(f"Enhanced symptom checker data: {symptoms}")
        
        # Generate enhanced assessment
        assessment = generate_enhanced_symptom_assessment(symptoms)
        
        return jsonify({
            'assessment': assessment,
            'timestamp': datetime.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error in symptom checker: {str(e)}")
        return jsonify({'error': 'Failed to process symptoms'}), 500

def generate_enhanced_symptom_assessment(symptoms):
    """Generate enhanced assessment based on symptom checker data"""
    
    # Extract user responses
    pain_level = symptoms.get('pain_level', 'Not specified')
    fever = symptoms.get('fever', 'Not specified')
    duration = symptoms.get('duration', 'Not specified')
    location = symptoms.get('location', 'Not specified')
    
    # Enhanced risk assessment algorithm
    risk_score = 0
    risk_factors = []
    
    # Pain level assessment
    if pain_level in ['Severe', 'Extreme']:
        risk_score += 3
        risk_factors.append('High pain level requiring attention')
    elif pain_level == 'Moderate':
        risk_score += 2
        risk_factors.append('Moderate pain level')
    
    # Fever assessment
    if fever == 'Yes':
        risk_score += 2
        risk_factors.append('Presence of fever indicates possible infection')
    
    # Duration assessment
    if duration == 'More than a week':
        risk_score += 2
        risk_factors.append('Prolonged symptoms warrant medical evaluation')
    elif duration == '1 week':
        risk_score += 1
    
    # Location-specific risk
    if location in ['Chest', 'Head']:
        risk_score += 1
        risk_factors.append(f'{location} symptoms may require prompt evaluation')
    
    # Determine urgency and recommendations
    if risk_score >= 5:
        urgency = 'HIGH PRIORITY'
        urgency_color = '🔴'
        action = 'Seek medical attention within 24 hours'
    elif risk_score >= 3:
        urgency = 'MODERATE PRIORITY'
        urgency_color = '🟡'
        action = 'Consider scheduling medical appointment within 2-3 days'
    else:
        urgency = 'LOW PRIORITY'
        urgency_color = '🟢'
        action = 'Monitor symptoms and practice self-care'
    
    # Generate comprehensive assessment
    assessment = f"**Enhanced Symptom Assessment** {urgency_color}\n\n"
    
    assessment += f"**Your Information:**\n• **Pain Level:** {pain_level}\n• **Fever Present:** {fever}\n• **Duration:** {duration}\n• **Primary Location:** {location}\n\n"
    assessment += f"**Risk Assessment:** {urgency}\n**Recommended Action:** {action}\n\n"
    
    assessment += "**Risk Factors Identified:**\n"
    
    if risk_factors:
        for factor in risk_factors:
            assessment += f"• {factor}\n"
    else:
        assessment += "• No significant risk factors identified\n"
    
    assessment += "\n**Personalized Recommendations:**\n\n"
    
    assessment += "**Immediate care:**\n• Rest and avoid strenuous activities\n• Stay well-hydrated with clear fluids\n• Monitor symptom changes closely"
    
    # Add specific recommendations based on symptoms
    if fever == 'Yes':
        assessment += "\n• Take temperature regularly and record readings"
        assessment += "\n• Use fever reducers as appropriate for your age"
    
    if pain_level in ['Moderate', 'Severe', 'Extreme']:
        assessment += "\n• Apply appropriate pain management (heat/cold therapy)"
        assessment += "\n• Avoid activities that worsen the pain"
    
    if location == 'Head':
        assessment += "\n• Rest in a dark, quiet environment"
        assessment += "\n• Avoid screens and bright lights"
    elif location == 'Chest':
        assessment += "\n• Sit upright if breathing is affected"
        assessment += "\n• Avoid lying flat if it worsens symptoms"
    elif location == 'Abdomen':
        assessment += "\n• Try clear liquids and bland foods"
        assessment += "\n• Avoid dairy and spicy foods temporarily"
    
    assessment += f"\n\n**When to seek immediate medical care:**\n• Severe worsening of any symptoms\n• Development of difficulty breathing\n• Persistent high fever (>103°F/39.4°C)\n• Severe pain that doesn't respond to treatment\n• Signs of dehydration or confusion\n• Any symptoms that cause significant concern\n\n"
    
    assessment += "**Follow-up recommendations:**\n• Keep a detailed symptom diary\n• Take photos if visual symptoms are present\n• Note any triggers or patterns\n• Prepare list of questions for healthcare provider\n\n"
    assessment += "**Next steps:**\n• Schedule appropriate medical consultation based on urgency level\n• Continue monitoring with our chatbot for symptom tracking\n• Use additional features (image analysis) if applicable\n\n"
    assessment += "**⚠️ Important Disclaimer:** This assessment provides general guidance based on your responses and standard medical protocols. It does not constitute professional medical diagnosis or treatment."
    
    return assessment

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)