public class DiagnosisController {
    
    
    
    @AuraEnabled(cacheable=true)
    public static List<Doctor__c> getDoctors() {
        return [SELECT Id, Name, Gender__c, Specialization_c__c, City__c, Contact_Phone__c FROM Doctor__c LIMIT 5];
    }
	
    //Gemini Integration for ChatBot
    //Contents-
    //Prompt {input form Textbox}
    //Response {output in Chat}
    @AuraEnabled(cacheable = true)
    public static String getDiagnosis(String prompt){
        
        Http http = new Http();
        HttpRequest req = new HttpRequest();
       
        //Add yout GEMINI -API KEY HERE
        req.setEndpoint('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=');
        req.setMethod('POST');
        req.setHeader('Content-Type','application/json');
        
        
        
        //CustomPrompt+Prompt
        String customPrompt = 'You are a pharmacy assistant knowledgeable about the following medicines: Burnol Cream, Calcium Tablets, Cetirizine, Clove Oil Gel, Cough Syrup, D Cold Total, Electrical Powder, Ergotamine, Ibuprofen, Lip Balm, Loratadine, Moisturizing Cream, Moov Spray, Multivitamin Tablets, Oral Pain Relief Gel, ORS Sachet, Paracetamol, Silver Sulfadiazine Cream, Sumatriptan, Volini Gel. Based on the following symptom description'
            + prompt + 
            ', suggest up to 5 appropriate medicines from the list above. Provide the answer in no more than 3 sentences and list the medicine names clearly.Respond without disclaimers or requests for additional input.';
        req.setBody('{"contents": [{"parts": [{"text": "' + customPrompt + '"}]}]}');
        
        HttpResponse res = http.send(req);
        //System.debug('STATUS: ' + res.getStatusCode());
        //System.debug('BODY: ' + res.getBody());
        
        if(res.getStatusCode() == 200){
            //parse Response
            String rawResponse = res.getBody();
            Map<String, Object> resp =(Map<String,Object>)Json.deserializeUntyped(rawResponse);
            List<Object> candidates = (List<Object>)resp.get('candidates');
            Map<String, Object> candidate = (Map<String, Object>) candidates[0]; //required a index postion
            Map<String, Object> content = (Map<String,Object>) candidate.get('content');
            List<Object> parts = (List<Object>) content.get('parts');
            Map<String, Object> part = (Map<String, Object>) parts[0]; //required a index postion
            String AnswerText = (String) part.get('text');
            system.debug('HealthCarePlus ChatBot'+answerText);
            getMedicineSuggestedbyGemini(answerText); //get the response from Gemini and send to function to search medicine inside Database
            return answerText;
            
        }else{
            throw new AuraHandledException('API calloutFailed:'+res.getStatusCode()+'-'+res.getBody());
        }
    }
    
    //Improved Integration
    @AuraEnabled(cacheable = true)    
    public static String getImprovedDiagnosis(String prompt){
        
        
        Http http = new Http();
        HttpRequest req = new HttpRequest();
        //NamedCred
        
        //Enetr your GEMINI -API KEY HERE
        req.setEndpoint('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=');
        req.setMethod('POST');
        req.setHeader('Content-Type','application/json');
        
        
        
        
       /*
        String medicineDataSet = ' Burnol Cream, Calcium Tablets, Cetirizine, Clove Oil Gel, Cough Syrup, D Cold Total, Electrical Powder, Ergotamine, Ibuprofen, Lip Balm, Loratadine, Moisturizing Cream, Moov Spray, Multivitamin Tablets, Oral Pain Relief Gel, ORS Sachet, Paracetamol, Silver Sulfadiazine Cream, Sumatriptan, Volini Gel';
        
        String customPrompt = 'You are a pharmacy assistant knowledgeable about the following medicines:'+medicineDataSet+'. Based on the following symptom description'
            + prompt + 
            ', suggest up to 5 appropriate medicines from the list above. Provide the answer in no more than 3 sentences and list the medicine names clearly.Respond without disclaimers or requests for additional input.';
        req.setBody('{"contents": [{"parts": [{"text": "' + customPrompt + '"}]}]}');
		*/
        
        req.setBody('{"contents": [{"parts": [{"text": "' + prompt + '"}]}]}');
        
        HttpResponse res = http.send(req);
        //System.debug('STATUS: ' + res.getStatusCode());
        //System.debug('BODY: ' + res.getBody());
        
        if(res.getStatusCode() == 200){
            //parse Response
            String rawResponse = res.getBody();
            Map<String, Object> resp =(Map<String,Object>)Json.deserializeUntyped(rawResponse);
            List<Object> candidates = (List<Object>)resp.get('candidates');
            Map<String, Object> candidate = (Map<String, Object>) candidates[0]; //required a index postion
            Map<String, Object> content = (Map<String,Object>) candidate.get('content');
            List<Object> parts = (List<Object>) content.get('parts');
            Map<String, Object> part = (Map<String, Object>) parts[0]; //required a index postion
            
            String AnswerText = (String) part.get('text'); //RESPONSE BY GEMINI
            system.debug('HealthCarePlus ChatBot'+answerText);
            
            getMedicineSuggestedbyGemini(answerText); //get the response from Gemini and send to function to search medicine inside Database
            return answerText;
            
        }else{
            throw new AuraHandledException('API calloutFailed:'+res.getStatusCode()+'-'+res.getBody());
        }
    }
    
    //only ask Question in Flow and assist the API to suggest medicine
    @AuraEnabled(cacheable = true) 
    public static String handleConversation(String prompt, Id sessionId){
        
        system.debug('inside Improved Diagnosis Flow');
        system.debug('SessionId'+SessionId);
        List<Chat_session__c> sessList = [SELECT Id, Session_Status__c, Current_Context__c, AI_Response_History__c FROM Chat_session__c WHERE  Id =: SessionId ];
		system.debug('sessList'+sessList);
        
        String Context = '';  
        String history = '';
        //Session to Update with  - Fields Context , History
        if(!sessList.isEmpty()){
          Chat_session__c  sess = sessList[0];
         Context = sess.Current_Context__c != null ? sess.Current_Context__c : '';
         history =  sess.AI_Response_History__c != null ? sess.AI_Response_History__c : '';
                         
        }
        
 		//Simplify Diagnosis into 3 simple steps
        Integer step = getCurrentStep(Context,history); //Custome Logic 
        system.debug('Current Step-->'+step);
         //CustomPrompt+Prompt
        //Store each response in Session of every Text Prompt 
        
        //Step one (Initial Symptom Identification) Ask the short screening questions above to get a baseline related to Prompt.
        //example- When did the symptom(s) start? Onset time helps with acute vs chronic.
        
        //step two (Follow-Up / Clarification of Key Symptoms) Follow up Question should be asked and Answer to that Question to be Stored into the Custom Session Object.
  
        //example- How severe is your symptom(s) on a scale of 1-10 (or mild / moderate / severe)?
        //example- Have the symptoms gotten better, worse, or stayed the same?
        //example- Have you used any medications or remedies so far (prescription, OTC, home remedies)?To avoid duplicates or interactions.
        
        //step three ( Summary & Follow-Up Plan with medicine recommendation)
        
         String followUp;
        if(step == 0){
            
			String SymptomIdentification = 'Ask 2-3 short screening questions to quickly identify the baseline symptoms related to'
                							 +prompt+'Use numbering and \n for line breaks. Keep questions brief and precise.';
            
            //String SymptomIdentification = 'Ask the short screening questions on to get a baseline. use \n instead of ** for Bullets and use Numbering. 2 or 3 Questions related to-'+ prompt; 
            followUp = getImprovedDiagnosis(SymptomIdentification); //Enter the 1st prompt and report A request for clarification Question regarding the Minor disease
            //here the Improved diagnose can return the response 
            system.debug('1st followup'+followUp);
            
        }else if(step == 1){
            String SymptomClarification = 'Ask 2 brief follow-up questions to clarify symptom details, focusing on severity, duration, and any remedies used.Use only yes/no response formats.Use numbering and \n for line breaks. Keep each question specific and directly related to'+prompt;
                
            //String SymptomClarification = 'How severe is your symptom on a scale of 1-5, easily answerable yes/no? Have you used any remedies so far?. use \n instead of ** for Bullets and use Numbering. Ask such related 3 Questions. '+prompt;
            followUp = getImprovedDiagnosis(SymptomClarification); 
            system.debug('2st followup'+followUp);
        }else{
            
        
        //Use a Dynamic Dataset According to Vending machine's medicine availibilty
        //*using static for now
        String medicineDataSet = ' Burnol Cream, Calcium Tablets, Cetirizine, Clove Oil Gel, Cough Syrup, D Cold Total, Electrical Powder, Ergotamine, Ibuprofen, Lip Balm, Loratadine, Moisturizing Cream, Moov Spray, Multivitamin Tablets, Oral Pain Relief Gel, ORS Sachet, Paracetamol, Silver Sulfadiazine Cream, Sumatriptan, Volini Gel';
        
            //According to Prompt of Step2 + the Overall context
        String customPrompt = 'You are a pharmacy assistant with knowledge of these medicines:'+medicineDataSet+'.Based on symptom details:'
            + prompt +' and history :'+ history+
            'it contains the info related to previous Question and Answer, meant for only for re-assessing, recommend the single best medicine and up to one additional option from the list. Include a brief note on prescription status or OTC use, and advice on what to do if symptoms worsen or improve. List medicine names clearly using numbering and \n for line breaks. Keep it within 3 sentences, no disclaimers.';
            
            followUp = getImprovedDiagnosis(customPrompt);//passing the Updated Prompt, returns String as Answers to Followup
            system.debug('All the QnA instances'+followUp);
        }
        system.debug('Final followup'+followup);
        return followup;
    }

    private static integer getCurrentStep(String context,String History){
        //Simple logic: counts Q/A pairs 
        Integer qCount = 0;
        if(History != null){
            List<String> splits = History.split('Q:');
            qCount = splits.size() - 1;
        }
        system.debug('Question count '+qCount);
        return Math.min(qCount, 2);
    }
    
    @AuraEnabled(cacheable=true)
    public static Customer__c getCustomerDetails(){
        Customer__c cust = [SELECT Id, Name__c, Gender__c, UserAge__c, Age__c FROM Customer__c ORDER BY CreatedDate Limit 1]; 
        return cust;
    }
    
    @AuraEnabled(cacheable=true)    
    //pass the response body message that i recieved
    public static Medicine__c getMedicineSuggestedbyGemini(String geminiResponse){
        if(String.isBlank(geminiResponse)) return null;
        // Normalize the response (remove punctuation, lowercase)
        String normalizedResponse = geminiResponse.replaceAll('[^a-zA-Z0-9 ]','').toLowerCase();
        
        // Query all the medicines
        List<Medicine__c> allMeds = [SELECT Id,Specifications__c, Price__c, Expiry_Date__c, Manufacturer__c, Name FROM Medicine__c];
        
        // Try to match full medicine names as a whole (case-insensitive)
        for(Medicine__c med : allMeds){
            if(String.isNotBlank(med.Name)) {
                String medNameNormalized = med.Name.replaceAll('[^a-zA-Z0-9 ]','').toLowerCase().trim();
                // Look for medicine name as a standalone word OR as a phrase
                if((' ' + normalizedResponse + ' ').contains(' ' + medNameNormalized + ' ')) {
                    system.debug('Medicine from SF: ' + med);
                    return med;
                }
            }
        }
        return null;
    }
    
    //Scenario
    //enable Callout for API - only 10 Qr code Generator
    //Get the medicine and Customer and Create Order Record
    @AuraEnabled
    public static Id handleCreateOrder(Id customerId, Id medicineId, Decimal priceOfMedicine){
       
        Order__c odr = new Order__c();
        // Set Name to current datetime
        odr.Name = Datetime.now().format('yyyy-MM-dd HH:mm:ss');
        odr.Customer__c = customerId;
        odr.medicine__c = medicineId;
        system.debug('---------------my Medicine Amount-----------'+priceOfMedicine);
        odr.Total_Amount__c = priceOfMedicine; 
        insert odr;
        
        //enable Callout for API - only 10 Qr code can be generated per Day 4 already used.
        QRCodeController.IntegrateQrcode(medicineId,odr.Id);
        return odr.Id;
    }
    
    @AuraEnabled(cacheable=true)
    //return the Order Id for OrderLWC Component to access
    public static order__c getIdDetailsOfOrder(Id orderId){
        return [SELECT Id, Status__c, Total_Amount__c, Payment_Method__c, Customer__c FROM Order__c WHERE Id =: orderId Limit 1];
    
    }
    
    @AuraEnabled(cacheable=true)
    //return the Order Id for OrderLWC Component to access
    public static Medicine__c getMedicineDetailsForOrder(Id orderId){
        Order__c order1 = [SELECT Id, Medicine__c FROM Order__c WHERE Id =: orderId Limit 1]; // get the medicine Id for order
        
        if(order1 != null && order1.Medicine__c != null){
            //Query the medicine and get it its field
            Medicine__c med = [SELECT Id, Expiry_Date__c, Price__c, Quantity_Available__c, Specifications__c, Manufacturer__c, Prescription_Required__c, Name
                               FROM Medicine__c WHERE Id =: order1.Medicine__c LIMIT 1];
            return med;
        }
        return null;
    
    }
    
    @AuraEnabled(cacheable=true)
    public static Medicine__c findMedicineByName(String MedicineName){
        return [SELECT Id from Medicine__c WHERE Name =: MedicineName LIMIT 1];
    }
    
    @AuraEnabled(cacheable=true)
    public static String getStatusVal(Id orderId){
        Order__c Ordr = [SELECT Id, status__c FROM order__c WHERE Id =: orderId Limit 1];
        if(Ordr.Status__c == 'paid'){
            return Ordr.Status__c;
        }
         else if(Ordr.Status__c != 'Paid') {
            throw new AuraHandledException('Payment not completed. QR Code cannot be generated.');
        }
        return 'Payment not completed. QR Code cannot be generated.';
    }
    
     @AuraEnabled(cacheable=true)
    public static Customer__c getCustomerByUser() {
        return [
            SELECT Id, Name__c, Age__c, Gender__c, Medical_History__c 
            FROM Customer__c 
            WHERE CreatedById = :UserInfo.getUserId()
            LIMIT 1
        ];
    }
}