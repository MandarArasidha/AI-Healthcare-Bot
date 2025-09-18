public class SessionHandler {
	
    @AuraEnabled
    public static Id createNewSession(Id userId){
        Chat_session__c sess = new Chat_session__c();
        sess.Name = 'Session_'+Datetime.now().format('yyyyMMdd_HHmmss');
        if(userId != null ){
            sess.Customer_Hplus__c = userId;
            
        }
        sess.Session_Status__c = 'active';
        insert sess;
        return sess.id;
    }
    
    @AuraEnabled
    public static void updateSessionHistory(Id sessionId , String userPrompt, String botResponse){
    	
        if(sessionId == null) {
            throw new AuraHandledException('Session Id is required');
        }
        system.debug('SessionId'+SessionId);
        Chat_session__c sessRecord = [SELECT Id, Session_Status__c, Current_Context__c, AI_Response_History__c FROM Chat_session__c WHERE  Id =: SessionId LIMIT 1];
		
        String existingHistory = sessRecord.AI_Response_History__c != null ? sessRecord.AI_Response_History__c : '';
        String UpdatedHistory = existingHistory + '\nUser: ' + userPrompt + '\nQ: ' + botResponse;
        system.debug('SessionId'+UpdatedHistory);
        sessRecord.AI_Response_History__c = UpdatedHistory;
        Update sessRecord;
                         
        
    }
}